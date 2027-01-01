import { countries } from '../shared/lists.ts'
import { checkInput, type Checked } from './check-input.ts'
import { checkNewEmployee, listQuerySchema } from './employee-input.ts'
import { addEmployee, findEmployee, listEmployees, type Database } from './employee-repository.ts'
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

/** Adds an employee, paid from the day they join. Gives their id. */
export async function createEmployee(db: Database, input: unknown): Promise<Checked<{ id: number }>> {
  const checked = checkNewEmployee(input)
  if (!checked.ok) return checked

  const { amount, ...employee } = checked.value
  const startingSalary = {
    amount,
    currency: countries[employee.country],
    effectiveDate: employee.joinedOn,
    reason: 'Starting salary',
  }
  return { ok: true, value: { id: await addEmployee(db, employee, startingSalary) } }
}

/** Finds an employee by the id in a web address, which can be any text. */
async function loadEmployee(db: Database, id: string, today: string) {
  return /^\d{1,9}$/.test(id) ? findEmployee(db, Number(id), today) : undefined
}
