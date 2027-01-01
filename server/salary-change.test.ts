import { expect, test } from 'vitest'
import { checkSalaryChange } from './salary-change.ts'

const employee = { currency: 'USD', joinedOn: '2024-03-01' }
const goodChange = { amount: '60000', effectiveDate: '2024-06-01', reason: 'Yearly raise' }

test.each([
  ['0', 'Enter a salary above zero.'],
  ['10000000000.01', 'This salary is too high. Check for extra zeros.'],
  ['fifty thousand', 'Enter the salary in USD as a plain number, such as 50000.'],
])('a salary of "%s" is refused: %s', (amount, message) => {
  const checked = checkSalaryChange({ ...goodChange, amount }, employee)

  expect(checked).toEqual({ ok: false, problems: [{ field: 'amount', message }] })
})

test.each([
  ['0.01', 1],
  ['60000', 6_000_000],
  ['10000000000', 1_000_000_000_000],
])('a salary of %s is accepted and becomes %i cents', (amount, cents) => {
  const checked = checkSalaryChange({ ...goodChange, amount }, employee)

  expect(checked).toMatchObject({ ok: true, change: { amount: cents } })
})

test('every mistake is reported together, each with its field', () => {
  const checked = checkSalaryChange({ amount: '0', effectiveDate: '2024-02-30', reason: '   ' }, employee)

  expect(checked).toEqual({
    ok: false,
    problems: [
      { field: 'amount', message: 'Enter a salary above zero.' },
      { field: 'effectiveDate', message: 'Enter the date the salary starts, such as 2026-04-01.' },
      { field: 'reason', message: 'Enter a reason.' },
    ],
  })
})

test('a missing field is reported like an empty one', () => {
  const checked = checkSalaryChange({}, employee)

  expect(checked).toMatchObject({
    ok: false,
    problems: [{ field: 'amount' }, { field: 'effectiveDate' }, { field: 'reason' }],
  })
})

test('a reason can have up to 200 characters', () => {
  const longest = 'a'.repeat(200)

  expect(checkSalaryChange({ ...goodChange, reason: longest }, employee)).toMatchObject({ ok: true })
  expect(checkSalaryChange({ ...goodChange, reason: longest + 'a' }, employee)).toEqual({
    ok: false,
    problems: [{ field: 'reason', message: 'Keep the reason to 200 characters or fewer.' }],
  })
})

test('a change can be backdated to the joining date, but not before it', () => {
  const onJoiningDate = checkSalaryChange({ ...goodChange, effectiveDate: '2024-03-01' }, employee)
  const dayBefore = checkSalaryChange({ ...goodChange, effectiveDate: '2024-02-29' }, employee)

  expect(onJoiningDate).toMatchObject({ ok: true })
  expect(dayBefore).toEqual({
    ok: false,
    problems: [{ field: 'effectiveDate', message: 'This employee joined on 2024-03-01. Enter that date or a later one.' }],
  })
})
