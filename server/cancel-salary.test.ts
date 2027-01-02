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
const historyOf = async (id: number) => (await api().get(`/api/employees/${id}`)).body.salaries
const cancel = (id: number, salaryId: number) => api().post(`/api/employees/${id}/salaries/${salaryId}/cancel`)
const addRaise = (employeeId: number, effectiveDate: string, amount: number) =>
  db.insert(salaries).values({ employeeId, effectiveDate, amount, currency: 'INR', reason: 'Raise' })

test('a planned raise is cancelled together with the entry it corrected, and both stay in the history', async () => {
  const id = await addPerson(db)
  await addRaise(id, '2026-10-01', 6_000_000)
  await addRaise(id, '2026-12-01', 70_000_000) // a typing mistake, which would count again if it were left
  await addRaise(id, '2026-12-01', 7_000_000) // its correction

  const { status } = await cancel(id, (await historyOf(id))[0].id)

  expect(status).toBe(200)
  expect(await historyOf(id)).toMatchObject([
    { amount: 7_000_000, status: 'cancelled' },
    { amount: 70_000_000, status: 'cancelled' },
    { amount: 6_000_000, status: 'planned' },
    { amount: 5_000_000, status: 'current' },
  ])
})

test('only a raise that is still planned can be cancelled, and not a starting salary', async () => {
  const id = await addPerson(db, { joinedOn: '2026-08-01' }) // joins next month
  await addRaise(id, '2026-12-01', 6_000_000)
  const working = await addPerson(db)
  const [raise, startingSalary] = await historyOf(id)
  const [current] = await historyOf(working)
  const problems = [{ field: 'salary', message: 'Only a planned raise can be cancelled, not a starting salary.' }]

  expect([raise, startingSalary, current].map((salary) => salary.canCancel)).toEqual([true, false, false])
  for (const [employeeId, salaryId] of [
    [id, startingSalary.id],
    [working, current.id],
    [working, raise.id], // of someone else
  ]) {
    const { status, body } = await cancel(employeeId, salaryId)
    expect(status).toBe(400)
    expect(body.problems).toEqual(problems)
  }
  expect((await historyOf(id)).map((salary: { status: string }) => salary.status)).toEqual(['planned', 'planned'])
})
