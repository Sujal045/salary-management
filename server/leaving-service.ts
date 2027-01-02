import { z } from 'zod'
import { checkInput } from './check-input.ts'
import { setLeavingDate, type Database } from './employee-repository.ts'
import { loadEmployee } from './employee-service.ts'

const lastDaySchema = z.object({ leavingDate: z.iso.date('Enter the last day at work, such as 2026-09-30.') })

/** Records the last day at work. Gives the raises that are cancelled because they would start after it. */
export async function recordLeaving(db: Database, id: string, input: unknown, today: string) {
  const employee = await loadEmployee(db, id, today)
  if (!employee) return undefined

  const checked = checkInput(lastDaySchema, input)
  if (!checked.ok) return checked

  const cancelledSalaries = await setLeavingDate(db, employee.id, checked.value.leavingDate)
  return { ok: true as const, value: { cancelledSalaries } }
}
