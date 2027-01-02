import { z } from 'zod'
import { ratesFrom, toDollars } from '../shared/rates.ts'
import { checkInput, type Checked } from './check-input.ts'
import { country } from './employee-input.ts'
import type { Database } from './employee-repository.ts'
import { paidFarFromMedian, payByCountry, payByJobTitle } from './insight-repository.ts'

// The limits in docs/requirements.md, to confirm with ACME. In a smaller group, one person moves the median too much.
const limits = { percent: 40, smallestGroup: 5 }

/** Pay for each country in its own currency, and in US dollars so that countries can be compared. */
export async function findPayByCountry(db: Database, today: string) {
  const groups = await payByCountry(db, today)
  return groups.map((group) => ({
    ...group,
    inDollars: {
      median: toDollars(group.median, group.currency),
      average: toDollars(group.average, group.currency),
      total: toDollars(group.total, group.currency),
      ratesFrom,
    },
  }))
}

export type CountryPay = Awaited<ReturnType<typeof findPayByCountry>>[number]

type JobTitlePay = Awaited<ReturnType<typeof payByJobTitle>>[number] & { tooSmallToCompare: boolean }

/** Pay for each job title in one country. Across countries the amounts would be in different currencies. */
export async function findPayByJobTitle(db: Database, query: unknown, today: string): Promise<Checked<JobTitlePay[]>> {
  const checked = checkInput(z.object({ country }), query)
  if (!checked.ok) return checked

  const groups = await payByJobTitle(db, checked.value.country, today)
  return {
    ok: true,
    value: groups.map((group) => ({ ...group, tooSmallToCompare: group.people < limits.smallestGroup })),
  }
}

/** People whose pay HR may want to look at, compared with others in the same job title and country. */
export function findPaidFarFromMedian(db: Database, today: string) {
  return paidFarFromMedian(db, today, limits)
}
