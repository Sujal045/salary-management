import { sql } from 'drizzle-orm'
import request from 'supertest'
import { beforeAll, beforeEach, expect, test } from 'vitest'
import { createTestDatabase, type TestDatabase } from '../test/database.ts'
import { createApp } from './app.ts'
import { addEmployee } from './employee-repository.ts'
import { employees, salaries } from './schema.ts'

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
function addPerson(details: Partial<typeof employees.$inferInsert> & { name: string }) {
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

async function namesFound(query: string) {
  const { body } = await getList(query)
  expect(body.total).toBe(body.employees.length)
  return body.employees.map((employee: { name: string }) => employee.name)
}

test('a search finds part of a name or an email, whatever the capital letters', async () => {
  await addPerson({ name: 'Asha Rao', email: 'a.rao@example.com' })
  await addPerson({ name: 'Natasha Bose', email: 'n.bose@example.com' })
  await addPerson({ name: 'Ben Hall', email: 'ben_hall@example.com' })

  expect(await namesFound('?search=asha')).toEqual(['Asha Rao', 'Natasha Bose'])
  expect(await namesFound('?search=N.BOSE')).toEqual(['Natasha Bose'])
  // % and _ mean "anything" in SQL, but HR means the character itself.
  expect(await namesFound('?search=%25')).toEqual([])
  expect(await namesFound('?search=n_h')).toEqual(['Ben Hall'])
})

test('country, department, job title and search work together', async () => {
  const match = { country: 'Japan', department: 'Sales', jobTitle: 'Sales Manager' }
  await addPerson({ name: 'Yuki Ito', ...match })
  await addPerson({ name: 'Yuki, other country', ...match, country: 'Germany' })
  await addPerson({ name: 'Yuki, other department', ...match, department: 'Finance' })
  await addPerson({ name: 'Yuki, other title', ...match, jobTitle: 'Account Manager' })
  await addPerson({ name: 'Other name', ...match })

  const query = '?search=yuki&country=Japan&department=Sales&jobTitle=Sales%20Manager'
  expect(await namesFound(query)).toEqual(['Yuki Ito'])
})

test('unknown choices and an unusable search are refused together', async () => {
  const { status, body } = await getList('?country=Atlantis&department=Magic&jobTitle=Wizard&search=%00')

  expect(status).toBe(400)
  expect(body.problems).toEqual([
    { field: 'search', message: 'Use normal characters only.' },
    { field: 'country', message: 'Choose a country from the list.' },
    { field: 'department', message: 'Choose a department from the list.' },
    { field: 'jobTitle', message: 'Choose a job title from the list.' },
  ])
})
