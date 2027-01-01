import { checkInput, type Checked } from './check-input.ts'
import { listQuerySchema } from './employee-input.ts'
import { listEmployees, type Database } from './employee-repository.ts'

const pageSize = 25

type EmployeeList = Awaited<ReturnType<typeof listEmployees>>

/** One page of the employees that match, with the salary that counts today. */
export async function findEmployees(db: Database, query: unknown, today: string): Promise<Checked<EmployeeList>> {
  const checked = checkInput(listQuerySchema, query)
  if (!checked.ok) return checked

  const { page, ...filters } = checked.value
  const part = { limit: pageSize, offset: (page - 1) * pageSize }
  return { ok: true, value: await listEmployees(db, today, filters, part) }
}
