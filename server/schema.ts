import { sql } from 'drizzle-orm'
import { bigint, boolean, check, date, index, integer, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core'

export const employees = pgTable(
  'employees',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: text().notNull(),
    email: text().notNull(),
    country: text().notNull(),
    department: text().notNull(),
    jobTitle: text('job_title').notNull(),
    joinedOn: date('joined_on').notNull(),
    // The last day at work. Empty while nobody has recorded that the person is leaving.
    leavingDate: date('leaving_date'),
  },
  (table) => [
    // Only for people without a leaving date, so someone who moves country can keep their email on the new record.
    uniqueIndex('one_current_employee_per_email')
      .on(sql`lower(${table.email})`)
      .where(sql`${table.leavingDate} is null`),
  ],
)

// A salary is never changed or deleted. A raise, a correction or a planned change is a new row.
export const salaries = pgTable(
  'salaries',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    employeeId: integer('employee_id')
      .notNull()
      .references(() => employees.id),
    // In minor units, such as cents. A plain integer would stop at about 21 million dollars.
    amount: bigint({ mode: 'number' }).notNull(),
    currency: text().notNull(),
    effectiveDate: date('effective_date').notNull(),
    reason: text().notNull(),
    cancelled: boolean().notNull().default(false),
  },
  (table) => [
    index('salaries_by_employee_and_date').on(table.employeeId, table.effectiveDate),
    check('salary_above_zero', sql`${table.amount} > 0`),
  ],
)
