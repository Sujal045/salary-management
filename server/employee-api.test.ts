import { sql } from 'drizzle-orm'
import request from 'supertest'
import { beforeAll, beforeEach, expect, test } from 'vitest'
import { createTestDatabase, type TestDatabase } from '../test/database.ts'
import { addPerson } from '../test/people.ts'
import { createApp } from './app.ts'
import { employees, salaries } from './schema.ts'

let db: TestDatabase

beforeAll(async () => {
  db = await createTestDatabase()
})

beforeEach(async () => {
  await db.execute(sql`truncate employees, salaries restart identity`)
})

const api = () => request(createApp({ db, today: () => '2026-07-01' }))

test('one employee is shown with every salary entry, the newest first', async () => {
  const id = await addPerson(db, { name: 'Asha Rao' })
  const entry = { employeeId: id, currency: 'INR', reason: 'Raise' }
  await db.insert(salaries).values([
    { ...entry, effectiveDate: '2026-12-01', amount: 7_000_000 }, // planned
    { ...entry, effectiveDate: '2026-06-01', amount: 60_000_000 }, // a typing mistake
    { ...entry, effectiveDate: '2026-06-01', amount: 6_000_000 }, // its correction
    { ...entry, effectiveDate: '2026-09-01', amount: 6_500_000, cancelled: true },
  ])

  const { status, body } = await api().get(`/api/employees/${id}`)

  expect(status).toBe(200)
  expect(body).toMatchObject({ id, name: 'Asha Rao', hasLeft: false, currentSalary: { amount: 6_000_000 } })
  expect(body.salaries).toMatchObject([
    { effectiveDate: '2026-12-01', amount: 7_000_000, cancelled: false },
    { effectiveDate: '2026-09-01', amount: 6_500_000, cancelled: true },
    { effectiveDate: '2026-06-01', amount: 6_000_000, cancelled: false },
    { effectiveDate: '2026-06-01', amount: 60_000_000, cancelled: false },
    { effectiveDate: '2026-01-01', amount: 5_000_000, cancelled: false },
  ])
})

test('each salary entry says what it means today', async () => {
  const employeeId = await addPerson(db)
  const entry = { employeeId, currency: 'INR', reason: 'Raise', amount: 6_000_000 }
  await db.insert(salaries).values([
    { ...entry, effectiveDate: '2026-12-01' },
    { ...entry, effectiveDate: '2026-12-01' },
    { ...entry, effectiveDate: '2026-09-01', cancelled: true },
    { ...entry, effectiveDate: '2026-07-01' },
  ])

  const { body } = await api().get(`/api/employees/${employeeId}`)

  expect(body.salaries.map((salary: { status: string }) => salary.status)).toEqual([
    'planned',
    'corrected',
    'cancelled',
    'current',
    'past',
  ])
})

test.each(['999', 'abc', '99999999999'])('there is no employee "%s"', async (id) => {
  const { status, body } = await api().get(`/api/employees/${id}`)

  expect(status).toBe(404)
  expect(body).toEqual({ message: 'This employee does not exist.' })
})

const newPerson = {
  name: 'Ben Hall',
  email: 'ben.hall@example.com',
  country: 'Japan',
  department: 'Sales',
  jobTitle: 'Sales Manager',
  joinedOn: '2026-08-01',
  amount: '7000000',
}

test('an employee is added with a salary that starts on their joining date', async () => {
  const added = await api().post('/api/employees').send(newPerson)
  const { amount, ...details } = newPerson

  expect(added.status).toBe(201)
  const { body } = await api().get(`/api/employees/${added.body.id}`)
  expect(body).toMatchObject({ ...details, leavingDate: null })
  expect(body.salaries).toMatchObject([
    { amount: Number(amount), currency: 'JPY', effectiveDate: '2026-08-01', reason: 'Starting salary' },
  ])
})

test('every mistake in a new employee is reported at once, each with its field', async () => {
  const mistakes = {
    name: ' ',
    email: 'ben.hall',
    country: 'constructor', // a word that exists on every JavaScript object
    department: 'Magic',
    jobTitle: 'Wizard',
    joinedOn: '2026-02-30',
    amount: 'a lot',
  }

  const { status, body } = await api().post('/api/employees').send(mistakes)

  expect(status).toBe(400)
  expect(body.problems).toEqual([
    { field: 'name', message: 'Enter a name.' },
    { field: 'email', message: 'Enter an email address, such as name@example.com.' },
    { field: 'country', message: 'Choose a country from the list.' },
    { field: 'department', message: 'Choose a department from the list.' },
    { field: 'jobTitle', message: 'Choose a job title from the list.' },
    { field: 'joinedOn', message: 'Enter a real date, such as 2026-04-01.' },
    { field: 'amount', message: 'Enter the salary as a plain number, such as 50000.' },
  ])
  expect(await db.$count(employees)).toBe(0)
})

test('the salary must fit the currency of the chosen country', async () => {
  const { body } = await api()
    .post('/api/employees')
    .send({ ...newPerson, amount: '7000000.50' }) // yen has no decimals

  expect(body.problems).toEqual([
    { field: 'amount', message: 'Enter the salary in JPY as a plain number, such as 50000.' },
  ])
})

test('an empty request reports every field', async () => {
  const { status, body } = await api().post('/api/employees')

  expect(status).toBe(400)
  expect(body.problems.map((problem: { field: string }) => problem.field)).toEqual(Object.keys(newPerson))
})

const emailInUse = { field: 'email', message: 'Another employee uses this email.' }

test('an email already in use is reported together with the other mistakes', async () => {
  await addPerson(db, { email: 'ben.hall@example.com' })

  const { status, body } = await api()
    .post('/api/employees')
    .send({ ...newPerson, name: '', email: 'Ben.Hall@Example.com' })

  expect(status).toBe(400)
  expect(body.problems).toEqual([{ field: 'name', message: 'Enter a name.' }, emailInUse])
})

test('when two people add the same email at once, one is saved and the other sees the mistake', async () => {
  const answers = await Promise.all([1, 2].map(() => api().post('/api/employees').send(newPerson)))
  const [saved, refused] = answers.sort((a, b) => a.status - b.status)

  expect(saved.status).toBe(201)
  expect(refused.status).toBe(400)
  expect(refused.body.problems).toEqual([emailInUse])
})

const changedDetails = {
  name: 'Asha Rao-Mehta',
  email: 'asha.mehta@example.com',
  department: 'People',
  jobTitle: 'Recruiter',
  joinedOn: '2025-12-01',
}

test('the details of an employee can be changed, and the salaries stay as they were', async () => {
  const id = await addPerson(db)
  const before = await api().get(`/api/employees/${id}`)

  const { status } = await api().put(`/api/employees/${id}`).send(changedDetails)

  expect(status).toBe(200)
  const after = await api().get(`/api/employees/${id}`)
  expect(after.body).toEqual({ ...before.body, ...changedDetails })
})

test('every mistake in changed details is reported at once, and nothing is saved', async () => {
  await addPerson(db, { email: 'taken@example.com' })
  const id = await addPerson(db, { name: 'Asha Rao' })
  const mistakes = { ...changedDetails, name: '', email: 'taken@example.com', country: 'Japan', joinedOn: '2026-01-02' }

  const { status, body } = await api().put(`/api/employees/${id}`).send(mistakes)

  expect(status).toBe(400)
  expect(body.problems).toEqual([
    { field: 'name', message: 'Enter a name.' },
    { field: 'joinedOn', message: 'The first salary starts on 2026-01-01. Enter that date or an earlier one.' },
    { field: 'country', message: 'The country can’t be changed. Record a move as leaving, then add a new employee.' },
    { field: 'email', message: 'Another employee uses this email.' },
  ])
  expect((await api().get(`/api/employees/${id}`)).body.name).toBe('Asha Rao')
})

test('saving details with their own email and country is not a mistake', async () => {
  const id = await addPerson(db, { email: 'asha.rao@example.com', country: 'India' })

  const own = { ...changedDetails, email: 'ASHA.RAO@example.com', country: 'India' }
  expect((await api().put(`/api/employees/${id}`).send(own)).status).toBe(200)

  const withAMistake = await api().put(`/api/employees/${id}`).send({ ...own, name: '' })
  expect(withAMistake.body.problems).toEqual([{ field: 'name', message: 'Enter a name.' }])
})

test('the details of an unknown employee cannot be changed', async () => {
  const { status, body } = await api().put('/api/employees/999').send(changedDetails)

  expect(status).toBe(404)
  expect(body).toEqual({ message: 'This employee does not exist.' })
})

const raise = { amount: '60000', effectiveDate: '2026-04-01', reason: 'Yearly raise' }

test('a salary is changed from a date, in the currency of the employee', async () => {
  const id = await addPerson(db)

  const { status, body } = await api().post(`/api/employees/${id}/salaries`).send(raise)

  expect(status).toBe(201)
  expect(body).toEqual({ nextSalary: null })
  const after = await api().get(`/api/employees/${id}`)
  expect(after.body.currentSalary).toMatchObject({ ...raise, amount: 6_000_000, currency: 'INR' })
  expect(after.body.salaries).toHaveLength(2)
})

test('a change in April mentions the June raise that still applies, in its corrected form', async () => {
  const id = await addPerson(db)
  const entry = { employeeId: id, currency: 'INR', effectiveDate: '2026-06-01', reason: 'Raise' }
  await db.insert(salaries).values([
    { ...entry, effectiveDate: '2026-05-01', amount: 5_500_000, cancelled: true },
    { ...entry, amount: 70_000_000 },
    { ...entry, amount: 7_000_000 },
  ])

  const { status, body } = await api().post(`/api/employees/${id}/salaries`).send(raise)

  expect(status).toBe(201)
  expect(body.nextSalary).toMatchObject({ effectiveDate: '2026-06-01', amount: 7_000_000, currency: 'INR' })
})

test('every mistake in a salary change is reported, and nothing is saved', async () => {
  const id = await addPerson(db)
  const mistakes = { amount: '0', effectiveDate: '2025-12-31', reason: 'bell \u0007' }

  const { status, body } = await api().post(`/api/employees/${id}/salaries`).send(mistakes)

  expect(status).toBe(400)
  expect(body.problems).toEqual([
    { field: 'amount', message: 'Enter a salary above zero.' },
    { field: 'effectiveDate', message: 'This employee joined on 2026-01-01. Enter that date or a later one.' },
    { field: 'reason', message: 'Use normal characters only.' },
  ])
  expect(await db.$count(salaries)).toBe(1)
})

// On 1 April the salary is 50,000. The raise in June is not the one that a change in April replaces.
test.each([
  ['60000.01', 'The new salary, INR\u00a060,000.01, is 20% more than the INR\u00a050,000.00 it replaces.'],
  ['39000', 'The new salary, INR\u00a039,000.00, is 22% less than the INR\u00a050,000.00 it replaces.'],
  ['500000', 'The new salary, INR\u00a0500,000.00, is 900% more than the INR\u00a050,000.00 it replaces.'],
])('a change to %s is more than 20%, so it is saved only once HR confirms it', async (amount, message) => {
  const id = await addPerson(db)
  await db.insert(salaries).values({
    employeeId: id,
    amount: 20_000_000,
    currency: 'INR',
    effectiveDate: '2026-06-01',
    reason: 'Raise',
  })
  const save = (change: object) => api().post(`/api/employees/${id}/salaries`).send(change)

  const { status, body } = await save({ ...raise, amount })
  expect(status).toBe(400)
  expect(body.problems).toEqual([{ field: 'confirmed', message: `${message} Correct it, or confirm it.` }])
  expect(await db.$count(salaries)).toBe(2)

  expect((await save({ ...raise, amount, confirmed: 'yes' })).status).toBe(201)
  expect(await db.$count(salaries)).toBe(3)
})

test('the salary of an unknown employee cannot be changed', async () => {
  const { status, body } = await api().post('/api/employees/999/salaries').send(raise)

  expect(status).toBe(404)
  expect(body).toEqual({ message: 'This employee does not exist.' })
})

test('a request that cannot be read is the sender’s mistake', async () => {
  const send = (body: string) => api().post('/api/employees').type('json').send(body)

  const notJson = await send('{"name": ')
  const tooLarge = await send(JSON.stringify({ name: 'a'.repeat(200_000) }))

  expect(notJson.status).toBe(400)
  expect(tooLarge.status).toBe(413)
  expect(tooLarge.body).toEqual({ message: 'The request is not valid.' })
})

test('a joining date that the database cannot store is refused like any other mistake', async () => {
  const { status, body } = await api()
    .post('/api/employees')
    .send({ ...newPerson, joinedOn: '0000-01-01' })

  expect(status).toBe(400)
  expect(body.problems).toEqual([{ field: 'joinedOn', message: 'Enter a date from 1950 onwards.' }])
})
