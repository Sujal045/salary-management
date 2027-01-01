import { sql } from 'drizzle-orm'
import type { Database } from '../server/employee-repository.ts'
import { employees, salaries } from '../server/schema.ts'
import type { SampleEmployee } from './generate.ts'

// PostgreSQL accepts a limited number of values in one statement, so the rows go in groups.
const groupSize = 1000

/** Deletes every employee and salary, and saves the sample in their place. If it fails, nothing has changed. */
export async function replaceEmployees(db: Database, sample: SampleEmployee[]): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.execute(sql`truncate employees, salaries restart identity`)

    for (let start = 0; start < sample.length; start += groupSize) {
      const group = sample.slice(start, start + groupSize)

      const saved = await tx
        .insert(employees)
        .values(group.map(({ employee }) => employee))
        .returning({ id: employees.id, email: employees.email })
      const idOf = new Map(saved.map(({ email, id }) => [email, id]))

      const entries = group.flatMap(({ employee, salaries }) =>
        salaries.map((salary) => ({ ...salary, employeeId: idOf.get(employee.email)! })),
      )
      await tx.insert(salaries).values(entries)
    }
  })
}

/** Saves the sample. When there are employees already, it needs permission to replace them. Says whether it saved. */
export async function saveSample(db: Database, sample: SampleEmployee[], mayReplace: boolean): Promise<boolean> {
  const [anyone] = await db.select({ id: employees.id }).from(employees).limit(1)
  if (anyone && !mayReplace) return false

  await replaceEmployees(db, sample)
  return true
}
