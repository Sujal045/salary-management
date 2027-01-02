import { z } from 'zod'
import { checkInput, type Problem } from './check-input.ts'
import { setLeavingDate, updateEmployee, type Database } from './employee-repository.ts'
import { loadEmployee, saveUnlessEmailInUse } from './employee-service.ts'

// Someone who left can share their email with a current employee, for example after moving to another country.
const emailInUseAgain: Problem = {
  field: 'email',
  message: 'A current employee uses the same email. Change one of the two emails first.',
}

function lastDaySchema(joinedOn: string) {
  return z.object({
    leavingDate: z.iso
      .date({ error: 'Enter the last day at work, such as 2026-09-30.', abort: true })
      .refine((date) => date >= joinedOn, `This employee joined on ${joinedOn}. Enter that date or a later one.`),
  })
}

/** Records the last day at work. Gives the raises that are cancelled because they would start after it. */
export async function recordLeaving(db: Database, id: string, input: unknown, today: string) {
  const employee = await loadEmployee(db, id, today)
  if (!employee) return undefined

  const checked = checkInput(lastDaySchema(employee.joinedOn), input)
  if (!checked.ok) return checked

  const cancelledSalaries = await setLeavingDate(db, employee.id, checked.value.leavingDate)
  return { ok: true as const, value: { cancelledSalaries } }
}

/** Removes a last day that was recorded by mistake. The raises it cancelled stay cancelled. */
export async function removeLeaving(db: Database, id: string, today: string) {
  const employee = await loadEmployee(db, id, today)
  if (!employee) return undefined

  return saveUnlessEmailInUse(async () => {
    await updateEmployee(db, employee.id, { leavingDate: null })
    return { id: employee.id }
  }, emailInUseAgain)
}
