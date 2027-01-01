import type { Database } from './employee-repository.ts'
import { salaries } from './schema.ts'

type Salary = typeof salaries.$inferSelect

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function findCurrentSalary(db: Database, employeeId: number, today: string): Promise<Salary | undefined> {
  return undefined
}
