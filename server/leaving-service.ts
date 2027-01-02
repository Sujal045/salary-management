import { z } from 'zod'
import { countries } from '../shared/lists.ts'
import { checkInput, type Problem } from './check-input.ts'
import { saveReturn, setLeavingDate, updateEmployee, type Database } from './employee-repository.ts'
import { loadEmployee, saveUnlessEmailInUse } from './employee-service.ts'
import { amountSchema } from './salary-change.ts'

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

function returnSchema(currency: string) {
  return z.object({
    returnDate: z.iso.date('Enter the first day back at work, such as 2026-09-30.'),
    amount: amountSchema(currency),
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

/** Records that someone is back at work, with a new salary from that day. Their earlier salaries stay. */
export async function recordReturn(db: Database, id: string, input: unknown, today: string) {
  const employee = await loadEmployee(db, id, today)
  if (!employee) return undefined

  const currency = countries[employee.country]
  const checked = checkInput(returnSchema(currency), input)
  if (!checked.ok) return checked

  const { returnDate, amount } = checked.value
  await saveReturn(db, employee.id, { amount, currency, effectiveDate: returnDate, reason: 'Came back' })
  return { ok: true as const, value: { id: employee.id } }
}
