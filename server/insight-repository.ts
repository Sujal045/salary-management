import { and, asc, count, desc, eq, gte, isNull, or, sql } from 'drizzle-orm'
import type { Database } from './employee-repository.ts'
import { currentSalaries } from './salary-repository.ts'
import { employees } from './schema.ts'

/**
 * Everyone the figures are about, with the salary that counts today. Nobody has one before they join.
 * It is a WITH query, so PostgreSQL works it out once, even when a query uses it twice.
 */
function paidPeople(db: Database, today: string) {
  const current = currentSalaries(db, today)
  const query = db
    .select({
      id: employees.id,
      name: employees.name,
      country: employees.country,
      jobTitle: employees.jobTitle,
      currency: current.currency,
      amount: current.amount,
    })
    .from(employees)
    .innerJoin(current, eq(current.employeeId, employees.id))
    .where(or(isNull(employees.leavingDate), gte(employees.leavingDate, today)))

  return db.$with('paid_people').as(query)
}

type PaidPeople = ReturnType<typeof paidPeople>

/** Not rounded: with an even number of people, it can end in half a minor unit. */
function median({ amount }: PaidPeople) {
  return sql`percentile_cont(0.5) within group (order by ${amount})::numeric`
}

/** The figures for one group of people who are paid in the same currency, in whole minor units. */
function payFigures(paid: PaidPeople) {
  const { amount } = paid
  return {
    people: count(),
    median: sql`round(${median(paid)})`.mapWith(Number),
    average: sql`round(avg(${amount}))`.mapWith(Number),
    total: sql`sum(${amount})`.mapWith(Number),
  }
}

export function payByCountry(db: Database, today: string) {
  const paid = paidPeople(db, today)
  return db
    .with(paid)
    .select({ country: paid.country, currency: paid.currency, ...payFigures(paid) })
    .from(paid)
    .groupBy(paid.country, paid.currency)
    .orderBy(paid.country)
}

export function payByJobTitle(db: Database, country: string, today: string) {
  const paid = paidPeople(db, today)
  return db
    .with(paid)
    .select({ jobTitle: paid.jobTitle, currency: paid.currency, ...payFigures(paid) })
    .from(paid)
    .where(eq(paid.country, country))
    .groupBy(paid.jobTitle, paid.currency)
    .orderBy(paid.jobTitle)
}

type Limits = { percent: number; smallestGroup: number }

/** People paid more than the given percentage above or below the median of their group, furthest first. */
export function paidFarFromMedian(db: Database, today: string, limits: Limits) {
  const paid = paidPeople(db, today)
  // Same job title and country, with enough people to compare.
  const groups = db
    .select({ country: paid.country, jobTitle: paid.jobTitle, median: median(paid).as('median') })
    .from(paid)
    .groupBy(paid.country, paid.jobTitle)
    .having(gte(count(), limits.smallestGroup))
    .as('groups')
  const percentFromMedian = sql`100 * (${paid.amount} - ${groups.median}) / ${groups.median}`

  return db
    .with(paid)
    .select({
      id: paid.id,
      name: paid.name,
      country: paid.country,
      jobTitle: paid.jobTitle,
      currency: paid.currency,
      amount: paid.amount,
      median: sql`round(${groups.median})`.mapWith(Number),
      percentFromMedian: sql`round(${percentFromMedian}, 1)`.mapWith(Number),
    })
    .from(paid)
    .innerJoin(groups, and(eq(groups.country, paid.country), eq(groups.jobTitle, paid.jobTitle)))
    .where(sql`abs(${percentFromMedian}) > ${limits.percent}`)
    .orderBy(desc(sql`abs(${percentFromMedian})`), asc(paid.id))
}
