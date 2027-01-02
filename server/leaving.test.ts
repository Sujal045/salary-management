import { sql } from 'drizzle-orm'
import request from 'supertest'
import { beforeAll, beforeEach, expect, test } from 'vitest'
import { createTestDatabase, type TestDatabase } from '../test/database.ts'
import { addPerson } from '../test/people.ts'
import { createApp } from './app.ts'
import { salaries } from './schema.ts'

let db: TestDatabase

beforeAll(async () => {
  db = await createTestDatabase()
})

beforeEach(async () => {
  await db.execute(sql`truncate employees, salaries restart identity`)
})

const api = () => request(createApp({ db, today: () => '2026-07-01' }))
const addRaise = (employeeId: number, effectiveDate: string, amount: number) =>
  db.insert(salaries).values({ employeeId, effectiveDate, amount, currency: 'INR', reason: 'Raise' })

test('a last day is recorded, and only the raises after it are cancelled', async () => {
  const id = await addPerson(db)
  await addRaise(id, '2026-09-30', 6_000_000)
  await addRaise(id, '2026-10-01', 70_000_000) // a typing mistake
  await addRaise(id, '2026-10-01', 7_000_000) // its correction
  const someoneElse = await addPerson(db)
  await addRaise(someoneElse, '2026-10-01', 8_000_000)

  const { status, body } = await api().put(`/api/employees/${id}/leaving-date`).send({ leavingDate: '2026-09-30' })

  expect(status).toBe(200)
  expect(body).toMatchObject({ cancelledSalaries: [{ effectiveDate: '2026-10-01', amount: 7_000_000, cancelled: true }] })
  const leaver = (await api().get(`/api/employees/${id}`)).body
  expect(leaver).toMatchObject({ leavingDate: '2026-09-30', hasLeft: false })
  const statuses = leaver.salaries.map((salary: { status: string }) => salary.status)
  expect(statuses).toEqual(['cancelled', 'cancelled', 'planned', 'current'])
  expect((await api().get(`/api/employees/${someoneElse}`)).body.salaries[0].status).toBe('planned')
})

test('the last day can be the joining date, but not before it', async () => {
  const id = await addPerson(db, { joinedOn: '2026-01-15' })
  const saveLastDay = (leavingDate: string) => api().put(`/api/employees/${id}/leaving-date`).send({ leavingDate })

  const { status, body } = await saveLastDay('2026-01-14')
  expect(status).toBe(400)
  expect(body.problems).toEqual([
    { field: 'leavingDate', message: 'This employee joined on 2026-01-15. Enter that date or a later one.' },
  ])
  expect((await saveLastDay('2026-01-15')).status).toBe(200)
})

test('a wrong last day can be changed or removed, and the raises it cancelled stay cancelled', async () => {
  const id = await addPerson(db)
  await addRaise(id, '2026-06-01', 6_000_000)
  const address = `/api/employees/${id}/leaving-date`
  await api().put(address).send({ leavingDate: '2026-05-31' })

  await api().put(address).send({ leavingDate: '2026-06-15' })
  expect((await api().get(`/api/employees/${id}`)).body).toMatchObject({ leavingDate: '2026-06-15', hasLeft: true })

  expect((await api().delete(address)).status).toBe(200)
  const { body } = await api().get(`/api/employees/${id}`)
  expect(body).toMatchObject({ leavingDate: null, hasLeft: false, currentSalary: { amount: 5_000_000 } })
  expect(body.salaries[0]).toMatchObject({ amount: 6_000_000, status: 'cancelled' })
})

const emailTaken = {
  field: 'email',
  message: 'A current employee uses the same email. Change one of the two emails first.',
}

test('a last day is not removed while a current employee uses the same email', async () => {
  const id = await addPerson(db, { email: 'asha@example.com', leavingDate: '2026-06-30' })
  await addPerson(db, { email: 'Asha@example.com' })

  const { status, body } = await api().delete(`/api/employees/${id}/leaving-date`)

  expect(status).toBe(400)
  expect(body.problems).toEqual([emailTaken])
})

test('a salary can start on the last day, but not after it', async () => {
  const id = await addPerson(db, { leavingDate: '2026-09-30' })
  const changeSalary = (effectiveDate: string) =>
    api().post(`/api/employees/${id}/salaries`).send({ amount: '60000', effectiveDate, reason: 'Raise' })

  const { status, body } = await changeSalary('2026-10-01')
  expect(status).toBe(400)
  expect(body.problems).toEqual([
    { field: 'effectiveDate', message: 'The last day of this employee is 2026-09-30. Enter that date or an earlier one.' },
  ])
  expect((await changeSalary('2026-09-30')).status).toBe(201)
})

test('someone who comes back keeps their history, and gets a new salary from the return date', async () => {
  const id = await addPerson(db, { leavingDate: '2026-03-31' })

  const { status } = await api().post(`/api/employees/${id}/return`).send({ returnDate: '2026-07-01', amount: '60000' })

  expect(status).toBe(201)
  const { body } = await api().get(`/api/employees/${id}`)
  expect(body).toMatchObject({ leavingDate: null, hasLeft: false, joinedOn: '2026-01-01' })
  expect(body.salaries).toMatchObject([
    { effectiveDate: '2026-07-01', amount: 6_000_000, currency: 'INR', reason: 'Came back', status: 'current' },
    { effectiveDate: '2026-01-01', amount: 5_000_000, reason: 'Starting salary', status: 'past' },
  ])
})

test.each([
  ['2026-03-31', '2026-03-31', 'The last day of this employee is 2026-03-31. Enter a later date.'],
  ['2026-03-31', '2026-07-02', 'Enter today’s date or an earlier one. A return is recorded once it has happened.'],
  [null, '2026-07-01', 'This employee has no last day, so they can’t come back.'],
])('with last day %s, a return on %s is refused', async (leavingDate, returnDate, message) => {
  const id = await addPerson(db, { leavingDate })

  const { status, body } = await api().post(`/api/employees/${id}/return`).send({ returnDate, amount: '65000' })

  expect(status).toBe(400)
  expect(body.problems).toEqual([{ field: 'returnDate', message }])
})

test('a new salary that is far from the last one has to be confirmed before a return is saved', async () => {
  const id = await addPerson(db, { leavingDate: '2026-03-31' })
  const comeBack = (more: object) =>
    api().post(`/api/employees/${id}/return`).send({ returnDate: '2026-07-01', amount: '500000', ...more })

  const { status, body } = await comeBack({})
  expect(status).toBe(400)
  expect(body.problems).toMatchObject([{ field: 'confirmed', message: expect.stringContaining('900% more') }])
  expect((await api().get(`/api/employees/${id}`)).body).toMatchObject({ hasLeft: true, salaries: [{ amount: 5_000_000 }] })

  expect((await comeBack({ confirmed: 'yes' })).status).toBe(201)
  expect((await api().get(`/api/employees/${id}`)).body).toMatchObject({ hasLeft: false })
})

test('a return is not saved while a current employee uses the same email', async () => {
  const id = await addPerson(db, { email: 'asha@example.com', leavingDate: '2026-03-31' })
  await addPerson(db, { email: 'asha@example.com' })
  const comeBack = (amount: string) => api().post(`/api/employees/${id}/return`).send({ returnDate: '2026-07-01', amount })

  expect((await comeBack('65000')).body.problems).toEqual([emailTaken])
  expect((await comeBack('0')).body.problems).toEqual([
    { field: 'amount', message: 'Enter a salary above zero.' },
    emailTaken,
  ])
  const { body } = await api().get(`/api/employees/${id}`)
  expect(body).toMatchObject({ leavingDate: '2026-03-31', salaries: [{ reason: 'Starting salary' }] })
})
