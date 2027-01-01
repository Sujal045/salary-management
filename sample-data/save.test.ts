import { sql } from 'drizzle-orm'
import { beforeAll, beforeEach, expect, test } from 'vitest'
import { findCurrentSalary } from '../server/salary-repository.ts'
import { employees, salaries } from '../server/schema.ts'
import { createTestDatabase, type TestDatabase } from '../test/database.ts'
import { generateEmployees } from './generate.ts'
import { replaceEmployees } from './save.ts'

const sample = generateEmployees().slice(0, 50)
let db: TestDatabase

beforeAll(async () => {
  db = await createTestDatabase()
})

beforeEach(async () => {
  await db.execute(sql`truncate employees, salaries restart identity`)
})

test('saving the sample again restores it, whatever was changed in between', async () => {
  const everything = async () => ({
    employees: await db.select().from(employees).orderBy(employees.id),
    salaries: await db.select().from(salaries).orderBy(salaries.id),
  })

  await replaceEmployees(db, sample)
  const first = await everything()
  await db.update(employees).set({ name: 'Changed by a visitor' })
  await replaceEmployees(db, sample)

  expect(first.employees).toMatchObject(sample.map(({ employee }) => employee))
  expect(await everything()).toEqual(first)
})

test('everyone gets their own salaries', async () => {
  await replaceEmployees(db, sample)

  for (const [index, person] of sample.entries()) {
    const last = person.salaries.at(-1)
    expect(await findCurrentSalary(db, index + 1, '2027-12-31')).toMatchObject(last!)
  }
})
