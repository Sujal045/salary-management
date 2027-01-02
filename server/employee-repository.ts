import { and, eq, getTableColumns, ilike, isNull, ne, or, sql } from 'drizzle-orm'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import { addSalary, cancelSalariesAfter, currentSalaries } from './salary-repository.ts'
import { employees, salaries } from './schema.ts'

/** The live database, the one inside the tests, or a transaction on either. */
export type Database = PgDatabase<PgQueryResultHKT>

type NewEmployee = typeof employees.$inferInsert
type NewSalary = Omit<typeof salaries.$inferInsert, 'employeeId'>

/** Saves an employee with their starting salary, and gives the new employee's id. */
export function addEmployee(db: Database, employee: NewEmployee, startingSalary: NewSalary): Promise<number> {
  // In a transaction, a failure in the second insert also undoes the first.
  return db.transaction(async (tx) => {
    const [{ id }] = await tx.insert(employees).values(employee).returning({ id: employees.id })
    await tx.insert(salaries).values({ ...startingSalary, employeeId: id })
    return id
  })
}

/** Every column, and whether the last day at work has passed. */
function employeeFields(today: string) {
  return {
    ...getTableColumns(employees),
    hasLeft: sql<boolean>`coalesce(${employees.leavingDate} < ${today}, false)`,
  }
}

export async function findEmployee(db: Database, id: number, today: string) {
  const rows = await db.select(employeeFields(today)).from(employees).where(eq(employees.id, id))
  return rows.at(0)
}

export async function updateEmployee(db: Database, id: number, details: Partial<NewEmployee>) {
  await db.update(employees).set(details).where(eq(employees.id, id))
}

/** Saves the last day at work, and cancels the salaries that would start after it. Gives the cancelled ones. */
export function setLeavingDate(db: Database, id: number, leavingDate: string) {
  return db.transaction(async (tx) => {
    await updateEmployee(tx, id, { leavingDate })
    return cancelSalariesAfter(tx, id, leavingDate)
  })
}

/** Removes the last day at work, and adds the salary from the day the person came back. */
export function saveReturn(db: Database, id: number, salary: NewSalary) {
  return db.transaction(async (tx) => {
    await updateEmployee(tx, id, { leavingDate: null })
    await addSalary(tx, { ...salary, employeeId: id })
  })
}

/** Says whether a current employee, other than the given one, uses this email. Capital letters make no difference. */
export async function isEmailInUse(db: Database, email: string, exceptId?: number) {
  const sameEmail = sql`lower(${employees.email}) = lower(${email})`
  const someoneElse = exceptId ? ne(employees.id, exceptId) : undefined
  return (await db.$count(employees, and(sameEmail, isNull(employees.leavingDate), someoneElse))) > 0
}

/** Recognizes the error PostgreSQL gives when a save would break the rule of one current employee per email. */
export function isEmailConflict(error: unknown) {
  const cause = error instanceof Error ? error.cause : undefined
  return cause instanceof Error && 'constraint' in cause && cause.constraint === 'one_current_employee_per_email'
}

type Filters = { search?: string; country?: string; department?: string; jobTitle?: string }
type Part = { limit: number; offset: number }

/** Part of the employees that match every filter, sorted by name, and how many match in total. */
export async function listEmployees(db: Database, today: string, filters: Filters, part: Part) {
  const { search, country, department, jobTitle } = filters
  // and() and or() skip a filter that is undefined.
  const matches = and(
    search ? or(contains(employees.name, search), contains(employees.email, search)) : undefined,
    country ? eq(employees.country, country) : undefined,
    department ? eq(employees.department, department) : undefined,
    jobTitle ? eq(employees.jobTitle, jobTitle) : undefined,
  )

  const current = currentSalaries(db, today)
  const list = await db
    .select({
      ...employeeFields(today),
      currentSalary: { amount: current.amount, currency: current.currency },
    })
    .from(employees)
    .leftJoin(current, eq(current.employeeId, employees.id))
    .where(matches)
    .orderBy(employees.name, employees.id)
    .limit(part.limit)
    .offset(part.offset)

  return { employees: list, total: await db.$count(employees, matches) }
}

/** Finds text anywhere in a column, whatever the capital letters. */
function contains(column: typeof employees.name | typeof employees.email, text: string) {
  // In SQL, % and _ mean "anything". The backslash makes them normal characters again.
  return ilike(column, `%${text.replace(/[\\%_]/g, '\\$&')}%`)
}
