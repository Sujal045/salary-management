import { z } from 'zod'
import { parseAmount } from '../shared/money.ts'
import { checkInput, line } from './check-input.ts'
import { confirmedSchema } from './large-change.ts'

// Dates are text such as "2026-04-01", so comparing them as text puts them in the right order.
type Employee = { currency: string; joinedOn: string; leavingDate?: string | null }

// In minor units: 10 billion dollars, or 1 trillion yen. It only stops nonsense, because one limit has to fit
// currencies where a normal salary is in the hundreds of millions.
const highestAmount = 1_000_000_000_000

/** Reads an amount into minor units. Without a currency, when none is chosen yet, it only checks that it is a number. */
export function amountSchema(currency?: string) {
  const notANumber = `Enter the salary ${currency ? `in ${currency} ` : ''}as a plain number, such as 50000.`

  return z
    .string(notANumber)
    .transform((text) => parseAmount(text, currency ?? 'USD'))
    .pipe(
      z
        .number(notANumber)
        .positive('Enter a salary above zero.')
        .max(highestAmount, 'This salary is too high. Check for extra zeros.'),
    )
}

function salaryChangeSchema(employee: Employee) {
  return z.object({
    amount: amountSchema(employee.currency),
    effectiveDate: z.iso
      // abort: an impossible date gets this message only, and is not also compared with the joining date.
      .date({ error: 'Enter the date the salary starts, such as 2026-04-01.', abort: true })
      .refine(
        (date) => date >= employee.joinedOn,
        `This employee joined on ${employee.joinedOn}. Enter that date or a later one.`,
      )
      .refine(
        (date) => !employee.leavingDate || date <= employee.leavingDate,
        `The last day of this employee is ${employee.leavingDate}. Enter that date or an earlier one.`,
      ),
    reason: line('Enter a reason.').min(1, 'Enter a reason.'),
    confirmed: confirmedSchema,
  })
}

/** Checks a salary change sent by HR. The amount comes back in minor units, such as cents. */
export function checkSalaryChange(input: unknown, employee: Employee) {
  return checkInput(salaryChangeSchema(employee), input)
}
