import { z } from 'zod'
import { countries } from '../shared/lists.ts'
import { checkInput, type Checked, type Problem } from './check-input.ts'
import { checkDetails, checkNewEmployee, email, listQuerySchema } from './employee-input.ts'
import {
  addEmployee,
  findEmployee,
  isEmailConflict,
  isEmailInUse,
  listEmployees,
  updateEmployee,
  type Database,
} from './employee-repository.ts'
import { askAboutLargeChange } from './large-change.ts'
import { nextSalaryAfter } from './next-salary.ts'
import { checkSalaryChange } from './salary-change.ts'
import {
  addSalary,
  cancelSalariesOn,
  findCurrentSalary,
  listCountingSalaries,
  listSalaries,
} from './salary-repository.ts'

const pageSize = 25

export type EmployeeList = Awaited<ReturnType<typeof listEmployees>>

/** One page of the employees that match, with the salary that counts today. */
export async function findEmployees(db: Database, query: unknown, today: string): Promise<Checked<EmployeeList>> {
  const checked = checkInput(listQuerySchema, query)
  if (!checked.ok) return checked

  const { page, ...filters } = checked.value
  const part = { limit: pageSize, offset: (page - 1) * pageSize }
  return { ok: true, value: await listEmployees(db, today, filters, part) }
}

type SalaryStatus = 'planned' | 'current' | 'past' | 'corrected' | 'cancelled'

/** One employee with their salary history, or undefined when there is no such employee. */
export async function getEmployee(db: Database, id: string, today: string) {
  const employee = await loadEmployee(db, id, today)
  if (!employee) return undefined

  const currentSalary = (await findCurrentSalary(db, employee.id, today)) ?? null
  const entries = await listSalaries(db, employee.id)

  /** What an entry means today. The newest entries come first. */
  function statusOf(entry: (typeof entries)[number]): SalaryStatus {
    if (entry.cancelled) return 'cancelled'
    const counting = entries.find((other) => other.effectiveDate === entry.effectiveDate && !other.cancelled)
    if (counting !== entry) return 'corrected'
    if (entry.id === currentSalary?.id) return 'current'
    return entry.effectiveDate > today ? 'planned' : 'past'
  }

  // Someone who joins next month has a planned starting salary. Without it they would have no salary.
  const firstSalaryOn = entries.findLast((entry) => !entry.cancelled)?.effectiveDate
  const salaries = entries.map((entry) => {
    const status = statusOf(entry)
    return { ...entry, status, canCancel: status === 'planned' && entry.effectiveDate !== firstSalaryOn }
  })
  return { ...employee, currentSalary, salaries }
}

export type EmployeeDetails = NonNullable<Awaited<ReturnType<typeof getEmployee>>>

const emailInUse: Problem = { field: 'email', message: 'Another employee uses this email.' }

/** Adds an employee, paid from the day they join. Gives their id. */
export async function createEmployee(db: Database, input: unknown): Promise<Checked<{ id: number }>> {
  const checked = checkNewEmployee(input)
  if (!checked.ok) return addEmailProblem(db, input, checked.problems)

  const { amount, ...employee } = checked.value
  const startingSalary = {
    amount,
    currency: countries[employee.country],
    effectiveDate: employee.joinedOn,
    reason: 'Starting salary',
  }
  return saveUnlessEmailInUse(async () => ({ id: await addEmployee(db, employee, startingSalary) }))
}

/** Changes an employee's details, but not their salaries. Gives undefined when there is no such employee. */
export async function changeDetails(
  db: Database,
  id: string,
  input: unknown,
  today: string,
): Promise<Checked<{ id: number }> | undefined> {
  const employee = await loadEmployee(db, id, today)
  if (!employee) return undefined

  const oldestEntry = (await listSalaries(db, employee.id)).at(-1)!
  const checked = checkDetails(input, { country: employee.country, firstSalaryOn: oldestEntry.effectiveDate })
  if (!checked.ok) {
    // Someone with a leaving date may share their email with a current employee.
    return employee.leavingDate ? checked : addEmailProblem(db, input, checked.problems, employee.id)
  }

  return saveUnlessEmailInUse(async () => {
    await updateEmployee(db, employee.id, checked.value)
    return { id: employee.id }
  })
}

/**
 * Adds a salary entry, once HR has confirmed a large change. Gives the next salary that still applies after it, such as a
 * raise planned for later.
 */
export async function changeSalary(db: Database, id: string, input: unknown, today: string) {
  const employee = await loadEmployee(db, id, today)
  if (!employee) return undefined

  const currency = countries[employee.country]
  const checked = checkSalaryChange(input, { ...employee, currency })
  if (!checked.ok) return checked

  const { confirmed, ...change } = checked.value
  const replaced = await findCurrentSalary(db, employee.id, change.effectiveDate)
  const question = askAboutLargeChange(replaced, change.amount)
  if (question && !confirmed) return { ok: false as const, problems: [question] }

  await addSalary(db, { ...change, currency, employeeId: employee.id })
  const nextSalary = nextSalaryAfter(change.effectiveDate, await listCountingSalaries(db, employee.id))
  return { ok: true as const, value: { nextSalary: nextSalary ?? null } }
}

export type SavedSalary = Extract<Awaited<ReturnType<typeof changeSalary>>, { ok: true }>['value']

/** Cancels a raise that has not started yet. It stays in the history, marked as cancelled. */
export async function cancelSalary(db: Database, id: string, salaryId: string, today: string) {
  const employee = await getEmployee(db, id, today)
  if (!employee) return undefined

  const salary = employee.salaries.find((entry) => String(entry.id) === salaryId)
  if (!salary?.canCancel) {
    const message = 'Only a planned raise can be cancelled, not a starting salary.'
    return { ok: false as const, problems: [{ field: 'salary', message }] }
  }

  await cancelSalariesOn(db, employee.id, salary.effectiveDate)
  return { ok: true as const, value: { id: salary.id } }
}

/** When there are mistakes already, looks up the email too, so that HR sees every mistake at once. */
async function addEmailProblem(
  db: Database,
  input: unknown,
  problems: Problem[],
  exceptId?: number,
): Promise<Checked<never>> {
  const given = z.object({ email }).safeParse(input)
  const isInUse = given.success && (await isEmailInUse(db, given.data.email, exceptId))
  return { ok: false, problems: isInUse ? [...problems, emailInUse] : problems }
}

/** Saves, and lets the database decide about the email. That also works when two people save at the same moment. */
export async function saveUnlessEmailInUse<T>(save: () => Promise<T>, problem = emailInUse): Promise<Checked<T>> {
  try {
    return { ok: true, value: await save() }
  } catch (error) {
    if (isEmailConflict(error)) return { ok: false, problems: [problem] }
    throw error
  }
}

/** Finds an employee by the id in a web address, which can be any text. */
export async function loadEmployee(db: Database, id: string, today: string) {
  return /^\d{1,9}$/.test(id) ? findEmployee(db, Number(id), today) : undefined
}
