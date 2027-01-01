import { sql } from 'drizzle-orm'
import request from 'supertest'
import { beforeAll, beforeEach, expect, test } from 'vitest'
import { createTestDatabase, type TestDatabase } from '../test/database.ts'
import { createApp } from './app.ts'
import { addEmployee } from './employee-repository.ts'
import { salaries } from './schema.ts'

let db: TestDatabase

beforeAll(async () => {
  db = await createTestDatabase()
})

beforeEach(async () => {
  await db.execute(sql`truncate employees, salaries restart identity`)
})

function getList(query = '') {
  return request(createApp({ db, today: () => '2026-07-01' })).get(`/api/employees${query}`)
}

let number = 0
function addPerson(details: { name: string; leavingDate?: string }) {
  const person = {
    email: `person${++number}@example.com`,
    country: 'India',
    department: 'Engineering',
    jobTitle: 'Software Engineer',
    joinedOn: '2026-01-01',
    ...details,
  }
  const salary = { amount: 5_000_000, currency: 'INR', effectiveDate: person.joinedOn, reason: 'Starting salary' }
  return addEmployee(db, person, salary)
}

test('the list shows 25 employees at a time, sorted by name, and the total', async () => {
  for (let i = 26; i >= 1; i--) await addPerson({ name: `Person ${String(i).padStart(2, '0')}` })

  const first = await getList()
  const second = await getList('?page=2')

  expect(first.status).toBe(200)
  expect(first.body.total).toBe(26)
  expect(first.body.employees).toHaveLength(25)
  expect(first.body.employees[0]).toMatchObject({ name: 'Person 01', country: 'India', jobTitle: 'Software Engineer' })
  expect(second.body).toMatchObject({ total: 26, employees: [{ name: 'Person 26' }] })
})

test('each employee in the list has the salary that counts today', async () => {
  const employeeId = await addPerson({ name: 'Asha Rao' })
  const raise = { employeeId, currency: 'INR', reason: 'Raise' }
  await db.insert(salaries).values([
    { ...raise, amount: 6_000_000, effectiveDate: '2026-06-01' },
    { ...raise, amount: 7_000_000, effectiveDate: '2026-12-01' },
  ])

  const { body } = await getList()

  expect(body.employees[0].currentSalary).toEqual({ amount: 6_000_000, currency: 'INR' })
})

test('people who have left stay in the list and are marked, from the day after their last day', async () => {
  await addPerson({ name: 'Ben, left yesterday', leavingDate: '2026-06-30' })
  await addPerson({ name: 'Cara, last day today', leavingDate: '2026-07-01' })
  await addPerson({ name: 'Dev, staying' })

  const { body } = await getList()

  expect(body.employees.map((employee: { hasLeft: boolean }) => employee.hasLeft)).toEqual([true, false, false])
})

test.each(['0', '-1', 'two', '1.5'])('page "%s" is refused', async (page) => {
  const { status, body } = await getList(`?page=${page}`)

  expect(status).toBe(400)
  expect(body.problems).toEqual([{ field: 'page', message: 'Enter a page number from 1.' }])
})
