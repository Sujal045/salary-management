import { z } from 'zod'
import { countries } from '../shared/lists.ts'
import { checkInput, type Problem } from './check-input.ts'
import { isEmailInUse, saveReturn, setLeavingDate, updateEmployee, type Database } from './employee-repository.ts'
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

function returnSchema(currency: string, lastDay: string | null, today: string) {
  return z.object({
    returnDate: z.iso
      .date({ error: 'Enter the first day back at work, such as 2026-09-30.', abort: true })
      .refine(() => lastDay, 'This employee has no last day, so they can’t come back.')
      .refine((date) => !lastDay || date > lastDay, `The last day of this employee is ${lastDay}. Enter a later date.`)
      // Recording it removes the last day. Before the return, the person would count as working here, with their old salary.
      .refine((date) => date <= today, 'Enter today’s date or an earlier one. A return is recorded once it has happened.'),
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

export type SavedLeaving = Extract<Awaited<ReturnType<typeof recordLeaving>>, { ok: true }>['value']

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
  const checked = checkInput(returnSchema(currency, employee.leavingDate, today), input)
  if (!checked.ok) {
    const isInUse = await isEmailInUse(db, employee.email, employee.id)
    return { ok: false as const, problems: isInUse ? [...checked.problems, emailInUseAgain] : checked.problems }
  }

  const { returnDate, amount } = checked.value
  return saveUnlessEmailInUse(async () => {
    await saveReturn(db, employee.id, { amount, currency, effectiveDate: returnDate, reason: 'Came back' })
    return { id: employee.id }
  }, emailInUseAgain)
}
