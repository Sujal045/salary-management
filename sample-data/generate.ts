import type { employees, salaries } from '../server/schema.ts'
import { firstNames, lastNames } from './names.ts'
import { createRandom } from './random.ts'

export type SampleEmployee = {
  employee: typeof employees.$inferInsert
  salaries: Omit<typeof salaries.$inferInsert, 'employeeId'>[]
}

/** Makes up 10,000 employees. They are the same ones every time. */
export function generateEmployees(): SampleEmployee[] {
  const random = createRandom(2027)
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)]

  return Array.from({ length: 10_000 }, () => {
    const firstName = pick(firstNames)
    const lastName = pick(lastNames)
    return {
      employee: {
        name: `${firstName} ${lastName}`,
        email: `${firstName}.${lastName}@example.com`.toLowerCase(),
        country: 'India',
        department: 'Engineering',
        jobTitle: 'Software Engineer',
        joinedOn: '2026-01-01',
      },
      salaries: [{ amount: 5_000_000, currency: 'INR', effectiveDate: '2026-01-01', reason: 'Starting salary' }],
    }
  })
}
