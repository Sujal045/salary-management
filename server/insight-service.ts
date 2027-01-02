import { z } from 'zod'
import { checkInput, type Checked } from './check-input.ts'
import { country } from './employee-input.ts'
import type { Database } from './employee-repository.ts'
import { payByJobTitle } from './insight-repository.ts'

type JobTitlePay = Awaited<ReturnType<typeof payByJobTitle>>

/** Pay for each job title in one country. Across countries the amounts would be in different currencies. */
export async function findPayByJobTitle(db: Database, query: unknown, today: string): Promise<Checked<JobTitlePay>> {
  const checked = checkInput(z.object({ country }), query)
  if (!checked.ok) return checked

  return { ok: true, value: await payByJobTitle(db, checked.value.country, today) }
}
