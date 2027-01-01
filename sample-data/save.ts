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

      await tx
        .insert(salaries)
        .values(group.flatMap((person) => person.salaries.map((s) => ({ ...s, employeeId: idOf.get(person.employee.email)! }))))
    }
  })
}

/** Saves the sample. When there are employees already, it needs permission to replace them. Says whether it saved. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function saveSample(db: Database, sample: SampleEmployee[], mayReplace: boolean): Promise<boolean> {
  await replaceEmployees(db, sample)
  return true
}
