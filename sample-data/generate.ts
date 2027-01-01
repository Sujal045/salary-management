import type { employees, salaries } from '../server/schema.ts'
import { countries } from '../shared/lists.ts'
import { parseAmount } from '../shared/money.ts'
import { countryShares, jobs } from './company.ts'
import { firstNames, lastNames } from './names.ts'
import { createRandom } from './random.ts'

type Employee = typeof employees.$inferInsert
type Salary = Omit<typeof salaries.$inferInsert, 'employeeId'>
export type SampleEmployee = { employee: Employee; salaries: Salary[] }

// The sample was made for this date. A fixed date keeps the data the same on every run.
export const sampleToday = '2027-01-01'

/** Makes up 10,000 employees. They are the same ones every time. */
export function generateEmployees(): SampleEmployee[] {
  const random = createRandom(2027)
  return Array.from({ length: 10_000 }, (_, index) => generateEmployee(random, index + 1))
}

function generateEmployee(random: () => number, number: number): SampleEmployee {
  const firstName = pick(random, firstNames)
  const lastName = pick(random, lastNames)
  const { country, localPay } = pickByShare(random, countryShares)
  const { jobTitle, department, usualPay } = pickByShare(random, jobs)

  // Most people are paid within 15% of what is usual. One in a hundred is paid far less or far more.
  const nearUsual = 0.85 + random() * 0.3
  const factor = random() < 0.01 ? pick(random, [0.5, 1.6]) : nearUsual

  const joinedOn = randomDate(random, 2015)
  const leavingDate = pickLeavingDate(random, joinedOn)
  const history = generateHistory(random, joinedOn, usualPay * localPay * factor, countries[country])

  return {
    employee: {
      name: `${firstName} ${lastName}`,
      // The number keeps emails unique, because many people share a name.
      email: `${firstName}.${lastName}${number}@example.com`.toLowerCase(),
      country,
      department,
      jobTitle,
      joinedOn,
      leavingDate,
    },
    salaries: history.filter((salary) => !leavingDate || salary.effectiveDate <= leavingDate),
  }
}

/** A starting salary, then a raise on 1 April in about half of the years. April 2027 is still a plan. */
function generateHistory(random: () => number, joinedOn: string, startingPay: number, currency: string): Salary[] {
  const history = [
    { amount: toAmount(startingPay, currency), currency, effectiveDate: joinedOn, reason: 'Starting salary' },
  ]

  let pay = startingPay
  for (let year = Number(joinedOn.slice(0, 4)) + 1; year <= 2027; year++) {
    if (random() < 0.5) continue
    pay *= 1.02 + random() * 0.06
    const raise = { amount: toAmount(pay, currency), currency, effectiveDate: `${year}-04-01`, reason: 'Yearly raise' }

    // Now and then someone typed one zero too many, and corrected it with a new entry for the same date.
    if (random() < 0.005) {
      history.push({ ...raise, amount: raise.amount * 10 }, { ...raise, reason: 'Correction of a typing mistake' })
    } else {
      history.push(raise)
    }
  }
  return history
}

/** Most people have no leaving date. Some have left, and a few have told HR that they will leave. */
function pickLeavingDate(random: () => number, joinedOn: string): string | null {
  const chance = random()
  if (chance < 0.01) return '2027-01-31'
  if (chance > 0.09) return null

  const date = randomDate(random, Number(joinedOn.slice(0, 4)))
  return date > joinedOn ? date : '2026-12-31'
}

/** A date from the start of the given year to 28 December 2026. */
function randomDate(random: () => number, fromYear: number): string {
  const year = fromYear + Math.floor(random() * (2027 - fromYear))
  const month = 1 + Math.floor(random() * 12)
  const day = 1 + Math.floor(random() * 28)
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** Rounds made-up pay to whole hundreds, and reads it the same way as an amount typed by HR. */
function toAmount(pay: number, currency: string) {
  return parseAmount(String(Math.round(pay / 100) * 100), currency)!
}

function pick<T>(random: () => number, list: T[]): T {
  return list[Math.floor(random() * list.length)]
}

/** Picks an item so that one with twice the share is picked about twice as often. */
function pickByShare<T extends { share: number }>(random: () => number, list: T[]): T {
  let left = random() * list.reduce((total, item) => total + item.share, 0)
  return list.find((item) => (left -= item.share) < 0)!
}
