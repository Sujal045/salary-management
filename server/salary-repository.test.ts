import { sql } from 'drizzle-orm'
import { beforeAll, beforeEach, expect, test } from 'vitest'
import { createTestDatabase, type TestDatabase } from '../test/database.ts'
import { addEmployee } from './employee-repository.ts'
import { findCurrentSalary } from './salary-repository.ts'
import { salaries } from './schema.ts'

let db: TestDatabase
let employeeId: number

beforeAll(async () => {
  db = await createTestDatabase()
})

// Every test starts with one employee, paid 50,000 from January.
beforeEach(async () => {
  await db.execute(sql`truncate employees, salaries restart identity`)
  employeeId = await addEmployee(
    db,
    {
      name: 'Asha Rao',
      email: 'asha.rao@example.com',
      country: 'India',
      department: 'Engineering',
      jobTitle: 'Software Engineer',
      joinedOn: '2026-01-01',
    },
    { amount: 5_000_000, currency: 'INR', effectiveDate: '2026-01-01', reason: 'Starting salary' },
  )
})

function addSalary(amount: number, effectiveDate: string, cancelled = false) {
  return db.insert(salaries).values({ employeeId, amount, currency: 'INR', effectiveDate, reason: 'Raise', cancelled })
}

test('a raise counts from its first day, and not before', async () => {
  await addSalary(6_000_000, '2026-06-01')

  expect(await findCurrentSalary(db, employeeId, '2025-12-31')).toBeUndefined()
  expect(await findCurrentSalary(db, employeeId, '2026-05-31')).toMatchObject({ amount: 5_000_000 })
  expect(await findCurrentSalary(db, employeeId, '2026-06-01')).toMatchObject({ amount: 6_000_000 })
})

test('another employee’s salary is never mixed in', async () => {
  const other = { name: 'Ben', email: 'ben@example.com', country: 'India', department: 'Sales', jobTitle: 'Manager' }
  await addEmployee(
    db,
    { ...other, joinedOn: '2026-02-01' },
    { amount: 9_000_000, currency: 'INR', effectiveDate: '2026-02-01', reason: 'Starting salary' },
  )

  expect(await findCurrentSalary(db, employeeId, '2026-03-01')).toMatchObject({ amount: 5_000_000 })
})

test('a correction is a new entry for the same date: the latest entry counts, and both are kept', async () => {
  const june = { employeeId, currency: 'INR', effectiveDate: '2026-06-01', reason: 'Raise' }
  const mistake = { ...june, id: 101, amount: 60_000_000 } // one zero too many
  const correction = { ...june, id: 102, amount: 6_000_000 }
  // Stored in the opposite order, because without the rule PostgreSQL may pick the right one by luck.
  await db.insert(salaries).overridingSystemValue().values([correction, mistake])

  expect(await findCurrentSalary(db, employeeId, '2026-06-01')).toMatchObject({ amount: 6_000_000 })
  expect(await db.$count(salaries)).toBe(3)
})

test('a cancelled raise never counts', async () => {
  await addSalary(6_000_000, '2026-06-01', true)

  expect(await findCurrentSalary(db, employeeId, '2026-06-01')).toMatchObject({ amount: 5_000_000 })
})
