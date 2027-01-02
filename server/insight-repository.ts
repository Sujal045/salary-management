import { count, eq, gte, isNull, or, sql } from 'drizzle-orm'
import type { Database } from './employee-repository.ts'
import { currentSalaries } from './salary-repository.ts'
import { employees } from './schema.ts'

/** Everyone the figures are about, with the salary that counts today. Nobody has one before they join. */
function paidPeople(db: Database, today: string) {
  const current = currentSalaries(db, today)
  return db
    .select({
      country: employees.country,
      jobTitle: employees.jobTitle,
      currency: current.currency,
      amount: current.amount,
    })
    .from(employees)
    .innerJoin(current, eq(current.employeeId, employees.id))
    .where(or(isNull(employees.leavingDate), gte(employees.leavingDate, today)))
    .as('paid_people')
}

/** The figures for one group of people who are paid in the same currency, in whole minor units. */
function payFigures({ amount }: ReturnType<typeof paidPeople>) {
  return {
    people: count(),
    median: sql`round(percentile_cont(0.5) within group (order by ${amount})::numeric)`.mapWith(Number),
    average: sql`round(avg(${amount}))`.mapWith(Number),
    total: sql`sum(${amount})`.mapWith(Number),
  }
}

export function payByCountry(db: Database, today: string) {
  const paid = paidPeople(db, today)
  return db
    .select({ country: paid.country, currency: paid.currency, ...payFigures(paid) })
    .from(paid)
    .groupBy(paid.country, paid.currency)
    .orderBy(paid.country)
}

export function payByJobTitle(db: Database, country: string, today: string) {
  const paid = paidPeople(db, today)
  return db
    .select({ jobTitle: paid.jobTitle, currency: paid.currency, ...payFigures(paid) })
    .from(paid)
    .where(eq(paid.country, country))
    .groupBy(paid.jobTitle, paid.currency)
    .orderBy(paid.jobTitle)
}
