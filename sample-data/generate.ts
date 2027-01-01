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
    const { country } = pickByShare(countryShares)
    const { jobTitle, department } = pickByShare(jobs)
    const currency = countries[country]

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
          amount: parseAmount('50000', currency)!,
          currency,
          effectiveDate: '2026-01-01',
          reason: 'Starting salary',
        },
      ],
    }
  })
}
