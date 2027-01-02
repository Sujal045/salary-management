import { and, desc, eq, gt, lte } from 'drizzle-orm'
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

/** The entries that count for one employee: none that is cancelled, and only the latest one for each date. */
export function listCountingSalaries(db: Database, employeeId: number) {
  return db
    .selectDistinctOn([salaries.effectiveDate])
    .from(salaries)
    .where(and(eq(salaries.employeeId, employeeId), eq(salaries.cancelled, false)))
    .orderBy(salaries.effectiveDate, desc(salaries.id))
}

export async function addSalary(db: Database, salary: typeof salaries.$inferInsert) {
  await db.insert(salaries).values(salary)
}

/** Cancels every salary that starts after the date. Gives those that counted, without the ones corrected before. */
export async function cancelSalariesAfter(db: Database, employeeId: number, date: string) {
  const counting = await listCountingSalaries(db, employeeId)
  const cancelled = await db
    .update(salaries)
    .set({ cancelled: true })
    .where(and(eq(salaries.employeeId, employeeId), gt(salaries.effectiveDate, date)))
    .returning()
  return cancelled.filter((salary) => counting.some(({ id }) => id === salary.id))
}

/** Cancels every entry for one date. An entry that was corrected before would count again if only the latest was cancelled. */
export async function cancelSalariesOn(db: Database, employeeId: number, date: string) {
  await db
    .update(salaries)
    .set({ cancelled: true })
    .where(and(eq(salaries.employeeId, employeeId), eq(salaries.effectiveDate, date)))
}

/** Every entry of one employee, the newest first. Corrected and cancelled entries are included. */
export function listSalaries(db: Database, employeeId: number) {
  return db
    .select()
    .from(salaries)
    .where(eq(salaries.employeeId, employeeId))
    .orderBy(desc(salaries.effectiveDate), desc(salaries.id))
}
