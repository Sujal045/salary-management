import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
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
