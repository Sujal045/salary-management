import { desc, eq, lte } from 'drizzle-orm'
import type { Database } from './employee-repository.ts'
import { salaries } from './schema.ts'

/**
 * The salary that each employee has on the given date. This is the only place that decides which salary counts, so the
 * employee page and the insights always agree.
 */
function currentSalaries(db: Database, today: string) {
  return db
    .selectDistinctOn([salaries.employeeId])
    .from(salaries)
    .where(lte(salaries.effectiveDate, today))
    .orderBy(salaries.employeeId, desc(salaries.effectiveDate))
    .as('current_salaries')
}

export async function findCurrentSalary(db: Database, employeeId: number, today: string) {
  const current = currentSalaries(db, today)
  const rows = await db.select().from(current).where(eq(current.employeeId, employeeId))
  return rows.at(0)
}
