import { z } from 'zod'
import { countries } from '../shared/lists.ts'
import { checkInput, type Checked, type Problem } from './check-input.ts'
import { checkNewEmployee, email, listQuerySchema } from './employee-input.ts'
import {
  addEmployee,
  findEmployee,
  isEmailConflict,
  isEmailInUse,
  listEmployees,
  type Database,
} from './employee-repository.ts'
import { findCurrentSalary, listSalaries } from './salary-repository.ts'

const pageSize = 25

type EmployeeList = Awaited<ReturnType<typeof listEmployees>>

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

  return {
    ...employee,
    currentSalary: (await findCurrentSalary(db, employee.id, today)) ?? null,
    salaries: await listSalaries(db, employee.id),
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

/** When there are mistakes already, looks up the email too, so that HR sees every mistake at once. */
async function addEmailProblem(db: Database, input: unknown, problems: Problem[]): Promise<Checked<never>> {
  const given = z.object({ email }).safeParse(input)
  const isInUse = given.success && (await isEmailInUse(db, given.data.email))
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

/** Finds an employee by the id in a web address, which can be any text. */
async function loadEmployee(db: Database, id: string, today: string) {
  return /^\d{1,9}$/.test(id) ? findEmployee(db, Number(id), today) : undefined
}
