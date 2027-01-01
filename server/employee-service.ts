import { z } from 'zod'
import { checkInput, type Checked } from './check-input.ts'
import { listEmployees, type Database } from './employee-repository.ts'

const pageSize = 25
const wrongPage = 'Enter a page number from 1.'

const listQuerySchema = z.object({
  page: z
    .string(wrongPage)
    .regex(/^[1-9]\d{0,5}$/, wrongPage)
    .default('1')
    .transform(Number),
})

type EmployeeList = Awaited<ReturnType<typeof listEmployees>>

/** One page of employees, with the salary that counts today. */
export async function findEmployees(db: Database, query: unknown, today: string): Promise<Checked<EmployeeList>> {
  const checked = checkInput(listQuerySchema, query)
  if (!checked.ok) return checked

  const { page } = checked.value
  return { ok: true, value: await listEmployees(db, today, { limit: pageSize, offset: (page - 1) * pageSize }) }
}
