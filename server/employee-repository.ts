import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import { employees, salaries } from './schema.ts'

/** The live database, the one inside the tests, or a transaction on either. */
export type Database = PgDatabase<PgQueryResultHKT>

type NewEmployee = typeof employees.$inferInsert
type NewSalary = Omit<typeof salaries.$inferInsert, 'employeeId'>

/** Saves an employee with their starting salary, and gives the new employee's id. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function addEmployee(db: Database, employee: NewEmployee, startingSalary: NewSalary): Promise<number> {
  return 0
}
