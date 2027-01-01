import { and, desc, eq, lte } from 'drizzle-orm'
import type { Database } from './employee-repository.ts'
import { salaries } from './schema.ts'

/**
 * The salary that each employee has on the given date. This is the only place that decides which salary counts, so the
 * employee page and the insights always agree.
 */
export function currentSalaries(db: Database, today: string) {
  return db
    .selectDistinctOn([salaries.employeeId])
    .from(salaries)
    .where(and(eq(salaries.cancelled, false), lte(salaries.effectiveDate, today)))
    // Two entries can have the same date. The higher id was entered later, as a correction.
    .orderBy(salaries.employeeId, desc(salaries.effectiveDate), desc(salaries.id))
    .as('current_salaries')
}

export async function findCurrentSalary(db: Database, employeeId: number, today: string) {
  const current = currentSalaries(db, today)
  const rows = await db.select().from(current).where(eq(current.employeeId, employeeId))
  return rows.at(0)
}

/** Every entry of one employee, the newest first. Corrected and cancelled entries are included. */
export function listSalaries(db: Database, employeeId: number) {
  return db
    .select()
    .from(salaries)
    .where(eq(salaries.employeeId, employeeId))
    .orderBy(desc(salaries.effectiveDate), desc(salaries.id))
}
