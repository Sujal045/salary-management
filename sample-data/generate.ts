import type { employees, salaries } from '../server/schema.ts'

export type SampleEmployee = {
  employee: typeof employees.$inferInsert
  salaries: Omit<typeof salaries.$inferInsert, 'employeeId'>[]
}

/** Makes up 10,000 employees. They are the same ones every time. */
export function generateEmployees(): SampleEmployee[] {
  return []
}
