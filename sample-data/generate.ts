import type { employees, salaries } from '../server/schema.ts'
import { countries } from '../shared/lists.ts'
import { parseAmount } from '../shared/money.ts'
import { countryShares, jobs } from './company.ts'
import { firstNames, lastNames } from './names.ts'
import { createRandom } from './random.ts'

export type SampleEmployee = {
  employee: typeof employees.$inferInsert
  salaries: Omit<typeof salaries.$inferInsert, 'employeeId'>[]
}

// The sample was made for this date. A fixed date keeps the data the same on every run.
export const sampleToday = '2027-01-01'

/** Makes up 10,000 employees. They are the same ones every time. */
export function generateEmployees(): SampleEmployee[] {
  const random = createRandom(2027)
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)]
  const pickByShare = <T extends { share: number }>(list: T[]) => {
    let left = random() * list.reduce((total, item) => total + item.share, 0)
    return list.find((item) => (left -= item.share) < 0)!
  }

  return Array.from({ length: 10_000 }, (_, index) => {
    const firstName = pick(firstNames)
    const lastName = pick(lastNames)
    const { country, localPay } = pickByShare(countryShares)
    const { jobTitle, department, usualPay } = pickByShare(jobs)
    const currency = countries[country]

    // Most people are paid within 15% of what is usual. One in a hundred is paid far less or far more.
    const nearUsual = 0.85 + random() * 0.3
    const factor = random() < 0.01 ? pick([0.5, 1.6]) : nearUsual
    const pay = usualPay * localPay * factor

    return {
      employee: {
        name: `${firstName} ${lastName}`,
        // The number keeps emails unique, because many people share a name.
        email: `${firstName}.${lastName}${index + 1}@example.com`.toLowerCase(),
        country,
        department,
        jobTitle,
        joinedOn: '2026-01-01',
      },
      salaries: [
        {
          amount: toAmount(pay, currency),
          currency,
          effectiveDate: '2026-01-01',
          reason: 'Starting salary',
        },
      ],
    }
  })
}

/** Rounds made-up pay to whole hundreds, and reads it the same way as an amount typed by HR. */
function toAmount(pay: number, currency: string) {
  return parseAmount(String(Math.round(pay / 100) * 100), currency)!
}
