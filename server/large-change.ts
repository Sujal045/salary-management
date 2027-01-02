import { z } from 'zod'
import { formatMoney } from '../shared/money.ts'
import type { Problem } from './check-input.ts'

const largePercent = 20

type Salary = { amount: number; currency: string }

/** HR sends this after reading the question below. It is left out otherwise. */
export const confirmedSchema = z.literal('yes', 'Send "yes" to confirm a large change.').optional()

/** The question for HR when a salary changes by more than 20%, up or down. Gives undefined for a smaller change. */
export function askAboutLargeChange(replaced: Salary | undefined, amount: number): Problem | undefined {
  if (!replaced) return undefined

  const difference = Math.abs(amount - replaced.amount)
  // Multiplying keeps both sides whole numbers, so exactly 20% is never taken for more.
  if (difference * 100 <= replaced.amount * largePercent) return undefined

  const percent = Math.round((difference / replaced.amount) * 100).toLocaleString('en')
  const direction = amount > replaced.amount ? 'more' : 'less'
  const [newSalary, oldSalary] = [amount, replaced.amount].map((each) => formatMoney(each, replaced.currency))
  return {
    field: 'confirmed',
    message: `The new salary, ${newSalary}, is ${percent}% ${direction} than the ${oldSalary} it replaces. Correct it, or confirm it.`,
  }
}
