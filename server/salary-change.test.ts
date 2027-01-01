import { expect, test } from 'vitest'
import { checkSalaryChange } from './salary-change.ts'

const employee = { currency: 'USD' }

test.each([
  ['0', 'Enter a salary above zero.'],
  ['10000000000.01', 'This salary is too high. Check for extra zeros.'],
  ['fifty thousand', 'Enter the salary in USD as a plain number, such as 50000.'],
])('a salary of "%s" is refused: %s', (amount, message) => {
  const checked = checkSalaryChange({ amount }, employee)

  expect(checked).toEqual({ ok: false, problems: [{ field: 'amount', message }] })
})

test.each([
  ['0.01', 1],
  ['60000', 6_000_000],
  ['10000000000', 1_000_000_000_000],
])('a salary of %s is accepted and becomes %i cents', (amount, cents) => {
  const checked = checkSalaryChange({ amount }, employee)

  expect(checked).toEqual({ ok: true, change: { amount: cents } })
})
