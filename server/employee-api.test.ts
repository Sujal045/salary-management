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

test.each(['999', 'abc', '99999999999'])('there is no employee "%s"', async (id) => {
  const { status, body } = await api().get(`/api/employees/${id}`)

  expect(status).toBe(404)
  expect(body).toEqual({ message: 'This employee does not exist.' })
})
