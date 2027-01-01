import { z } from 'zod'
import { parseAmount } from '../shared/money.ts'

export type Problem = { field: string; message: string }

// Dates are text such as "2026-04-01", so comparing them as text puts them in the right order.
type Employee = { currency: string; joinedOn: string }
type SalaryChange = { amount: number; effectiveDate: string; reason: string }
type Checked = { ok: true; change: SalaryChange } | { ok: false; problems: Problem[] }

// In minor units: 10 billion dollars, or 1 trillion yen. It only stops nonsense, because one limit has to fit
// currencies where a normal salary is in the hundreds of millions.
const highestAmount = 1_000_000_000_000

function salaryChangeSchema(employee: Employee) {
  const notANumber = `Enter the salary in ${employee.currency} as a plain number, such as 50000.`

  return z.object({
    amount: z
      .string(notANumber)
      .transform((text) => parseAmount(text, employee.currency))
      .pipe(
        z
          .number(notANumber)
          .positive('Enter a salary above zero.')
          .max(highestAmount, 'This salary is too high. Check for extra zeros.'),
      ),
    effectiveDate: z.iso
      // abort: an impossible date gets this message only, and is not also compared with the joining date.
      .date({ error: 'Enter the date the salary starts, such as 2026-04-01.', abort: true })
      .refine(
        (date) => date >= employee.joinedOn,
        `This employee joined on ${employee.joinedOn}. Enter that date or a later one.`,
      ),
    reason: z
      .string('Enter a reason.')
      .trim()
      .min(1, 'Enter a reason.')
      .max(200, 'Keep the reason to 200 characters or fewer.'),
  })
}

/** Checks a salary change sent by HR. The amount comes back in minor units, such as cents. */
export function checkSalaryChange(input: unknown, employee: Employee): Checked {
  const result = salaryChangeSchema(employee).safeParse(input)
  if (result.success) return { ok: true, change: result.data }

  const problems = result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }))
  return { ok: false, problems }
}
