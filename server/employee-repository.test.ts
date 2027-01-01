import { sql } from 'drizzle-orm'
import { beforeAll, beforeEach, expect, test } from 'vitest'
import { createTestDatabase, type TestDatabase } from '../test/database.ts'
import { addEmployee } from './employee-repository.ts'
import { employees, salaries } from './schema.ts'

let db: TestDatabase

beforeAll(async () => {
  db = await createTestDatabase()
})

beforeEach(async () => {
  await db.execute(sql`truncate employees, salaries restart identity`)
})

const asha = {
  name: 'Asha Rao',
  email: 'asha.rao@example.com',
  country: 'India',
  department: 'Engineering',
  jobTitle: 'Software Engineer',
  joinedOn: '2026-01-01',
}
const startingSalary = { amount: 5_000_000, currency: 'INR', effectiveDate: '2026-01-01', reason: 'Starting salary' }

test('an employee is saved with their starting salary', async () => {
  const id = await addEmployee(db, asha, startingSalary)

  expect(await db.select().from(employees)).toMatchObject([{ id, ...asha, leavingDate: null }])
  expect(await db.select().from(salaries)).toMatchObject([{ employeeId: id, ...startingSalary, cancelled: false }])
})

test('when the starting salary cannot be saved, the employee is not saved either', async () => {
  await expect(addEmployee(db, asha, { ...startingSalary, amount: 0 })).rejects.toThrow()

  expect(await db.select().from(employees)).toEqual([])
})

test('two current employees cannot share an email, whatever the capital letters', async () => {
  await addEmployee(db, asha, startingSalary)

  const second = addEmployee(db, { ...asha, name: 'Asha Rao-Mehta', email: 'Asha.Rao@Example.com' }, startingSalary)

  await expect(second).rejects.toMatchObject({ cause: { constraint: 'one_current_employee_per_email' } })
})

test('an email can be used again once its owner has a leaving date', async () => {
  await addEmployee(db, { ...asha, leavingDate: '2026-06-30' }, startingSalary)
  await addEmployee(db, { ...asha, country: 'Germany', joinedOn: '2026-07-01' }, startingSalary)

  expect(await db.$count(employees)).toBe(2)
})
