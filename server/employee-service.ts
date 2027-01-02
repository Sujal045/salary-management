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
import { nextSalaryAfter } from './next-salary.ts'
import { checkSalaryChange } from './salary-change.ts'
import { addSalary, findCurrentSalary, listCountingSalaries, listSalaries } from './salary-repository.ts'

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

/** One employee with their salary history, or undefined when there is no such employee. */
export async function getEmployee(db: Database, id: string, today: string) {
  const employee = await loadEmployee(db, id, today)
  if (!employee) return undefined

  const currentSalary = await findCurrentSalary(db, employee.id, today)
  const entries = await listSalaries(db, employee.id)

  return {
    ...employee,
    currentSalary: currentSalary ?? null,
    salaries: entries.map((entry) => ({ ...entry, status: statusOf(entry, entries, today) })),
  }
}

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

/** Adds a salary entry. Gives the next salary that still applies after it, such as a raise planned for later. */
export async function changeSalary(db: Database, id: string, input: unknown, today: string) {
  const employee = await loadEmployee(db, id, today)
  if (!employee) return undefined

  const currency = countries[employee.country]
  const checked = checkSalaryChange(input, { currency, joinedOn: employee.joinedOn })
  if (!checked.ok) return checked

  const change = checked.value
  await addSalary(db, { ...change, currency, employeeId: employee.id })
  const nextSalary = nextSalaryAfter(change.effectiveDate, await listCountingSalaries(db, employee.id))
  return { ok: true as const, value: { nextSalary: nextSalary ?? null } }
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
async function saveUnlessEmailInUse<T>(save: () => Promise<T>): Promise<Checked<T>> {
  try {
    return { ok: true, value: await save() }
  } catch (error) {
    if (isEmailConflict(error)) return { ok: false, problems: [emailInUse] }
    throw error
  }
}

export type EmployeeDetails = NonNullable<Awaited<ReturnType<typeof getEmployee>>>

type Entry = Awaited<ReturnType<typeof listSalaries>>[number]

/** What one entry means today, given every entry of the same employee, the newest first. */
function statusOf(entry: Entry, entries: Entry[], today: string) {
  if (entry.cancelled) return 'cancelled'

  const counting = entries.filter((other) => !other.cancelled)
  const isLatestForItsDate = counting.find((other) => other.effectiveDate === entry.effectiveDate) === entry
  if (!isLatestForItsDate) return 'corrected'
  if (entry.effectiveDate > today) return 'planned'
  return counting.find((other) => other.effectiveDate <= today) === entry ? 'current' : 'past'
}

/** Finds an employee by the id in a web address, which can be any text. */
async function loadEmployee(db: Database, id: string, today: string) {
  return /^\d{1,9}$/.test(id) ? findEmployee(db, Number(id), today) : undefined
}
