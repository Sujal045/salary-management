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

const get = (address: string) => request(createApp({ db, today: () => '2026-07-01' })).get(`/api/insights${address}`)

test('each country shows its people, median, average and total, in its own currency', async () => {
  await addPerson(db, { country: 'Japan' }, 7_000_000)
  await addPerson(db, { country: 'India' }, 100)
  await addPerson(db, { country: 'India' }, 200)
  await addPerson(db, { country: 'India' }, 301)
  await addPerson(db, { country: 'India' }, 1000)

  const { status, body } = await get('/countries')

  expect(status).toBe(200)
  // Halves are rounded up to a whole minor unit: the median is 250.5 and the average is 400.25.
  expect(body).toMatchObject([
    { country: 'India', currency: 'INR', people: 4, median: 251, average: 400, total: 1601 },
    { country: 'Japan', currency: 'JPY', people: 1, median: 7_000_000, average: 7_000_000, total: 7_000_000 },
  ])
})

test('each country also shows its figures in US dollars, with the date of the rates', async () => {
  await addPerson(db, { country: 'India' }, 9_900_430)
  await addPerson(db, { country: 'India' }, 9_900_430)
  await addPerson(db, { country: 'India' }, 39_601_720)

  const { body } = await get('/countries')

  expect(body[0]).toMatchObject({ median: 9_900_430, average: 19_800_860, total: 59_402_580 })
  expect(body[0].inDollars).toEqual({ median: 105_850, average: 211_700, total: 635_100, ratesFrom: '2026-12-31' })
})

test('the figures use the salary that counts today, not an old, planned or cancelled one', async () => {
  const employeeId = await addPerson(db, { country: 'India' }, 100)
  const entry = { employeeId, currency: 'INR', reason: 'Raise' }
  await db.insert(salaries).values([
    { ...entry, amount: 200, effectiveDate: '2026-06-01' },
    { ...entry, amount: 300, effectiveDate: '2026-06-15', cancelled: true },
    { ...entry, amount: 400, effectiveDate: '2026-12-01' },
  ])

  expect((await get('/countries')).body).toMatchObject([{ people: 1, median: 200, total: 200 }])
})

test('someone counts from the day they join through their last day', async () => {
  await addPerson(db, { leavingDate: '2026-06-30' }, 100)
  await addPerson(db, { leavingDate: '2026-07-01' }, 200)
  await addPerson(db, { joinedOn: '2026-07-01' }, 400)
  await addPerson(db, { joinedOn: '2026-07-02' }, 800)

  expect((await get('/countries')).body).toMatchObject([{ people: 2, total: 600 }])
})

test('pay by job title shows only the chosen country', async () => {
  await addPerson(db, { country: 'Japan', jobTitle: 'Recruiter' }, 5_000_000)
  await addPerson(db, { country: 'Japan', jobTitle: 'Accountant' }, 6_000_000)
  await addPerson(db, { country: 'Japan', jobTitle: 'Accountant' }, 9_000_000)
  await addPerson(db, { country: 'India', jobTitle: 'Accountant' }, 100)

  const { status, body } = await get('/job-titles?country=Japan')

  expect(status).toBe(200)
  expect(body).toMatchObject([
    { jobTitle: 'Accountant', currency: 'JPY', people: 2, median: 7_500_000, average: 7_500_000, total: 15_000_000 },
    { jobTitle: 'Recruiter', currency: 'JPY', people: 1, median: 5_000_000, average: 5_000_000, total: 5_000_000 },
  ])
})

test.each(['', '?country=Atlantis'])('pay by job title needs a country from the list: "%s"', async (query) => {
  const { status, body } = await get(`/job-titles${query}`)

  expect(status).toBe(400)
  expect(body.problems).toEqual([{ field: 'country', message: 'Choose a country from the list.' }])
})

async function addGroup(country: string, amounts: number[]) {
  for (const amount of amounts) await addPerson(db, { name: `Paid ${amount}`, country }, amount)
}

test('people paid more than 40% from the median of their job title and country are listed, furthest first', async () => {
  // The median is 1000, so 600 and 1400 are exactly 40% away and are not listed.
  await addGroup('India', [1000, 1000, 1000, 600, 1400, 1401, 300])
  await addGroup('Japan', [10, 10, 10, 10, 10])

  const { status, body } = await get('/far-from-median')

  expect(status).toBe(200)
  const group = { country: 'India', jobTitle: 'Software Engineer', currency: 'INR', median: 1000 }
  expect(body).toEqual([
    { id: 7, name: 'Paid 300', amount: 300, percentFromMedian: -70, ...group },
    { id: 6, name: 'Paid 1401', amount: 1401, percentFromMedian: 40.1, ...group },
  ])
})

test('a group of fewer than 5 is marked as too small to compare, and nobody in it is listed', async () => {
  await addGroup('India', [1000, 1000, 1000, 9000])
  await addGroup('Japan', [1000, 1000, 1000, 1000, 9000])

  const india = await get('/job-titles?country=India')
  const japan = await get('/job-titles?country=Japan')
  const far = await get('/far-from-median')

  expect(india.body).toMatchObject([{ people: 4, tooSmallToCompare: true }])
  expect(japan.body).toMatchObject([{ people: 5, tooSmallToCompare: false }])
  expect(far.body).toMatchObject([{ country: 'Japan', amount: 9000 }])
})
