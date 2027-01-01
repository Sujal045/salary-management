import { eq, getTableColumns, sql } from 'drizzle-orm'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import { currentSalaries } from './salary-repository.ts'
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

/** Part of the employee list, sorted by name, and how many employees there are in total. */
export async function listEmployees(db: Database, today: string, part: { limit: number; offset: number }) {
  const current = currentSalaries(db, today)
  const list = await db
    .select({
      ...getTableColumns(employees),
      hasLeft: sql<boolean>`coalesce(${employees.leavingDate} < ${today}, false)`,
      currentSalary: { amount: current.amount, currency: current.currency },
    })
    .from(employees)
    .leftJoin(current, eq(current.employeeId, employees.id))
    .orderBy(employees.name, employees.id)
    .limit(part.limit)
    .offset(part.offset)

  return { employees: list, total: await db.$count(employees) }
}
