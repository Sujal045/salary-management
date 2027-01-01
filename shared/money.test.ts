import { expect, test } from 'vitest'
import { formatMoney, parseAmount } from './money.ts'

test.each([
  ['50000', 'USD', 5_000_000],
  ['50000.5', 'USD', 5_000_050],
  ['50000.50', 'USD', 5_000_050],
  ['0.29', 'USD', 29], // 0.29 * 100 is 28.999999999999996 in floating point
  ['5000000', 'JPY', 5_000_000], // yen has no decimals
  ['12000.125', 'KWD', 12_000_125], // Kuwaiti dinar has three
])('%s %s is read as %i in the smallest unit', (text, currency, expected) => {
  expect(parseAmount(text, currency)).toBe(expected)
})

test.each([
  ['50000.50', 'JPY'],
  ['50000.505', 'USD'],
  ['50,000', 'USD'],
  ['-50000', 'USD'],
  ['5e4', 'USD'],
  ['', 'USD'],
])('"%s" %s is refused, not rounded or guessed', (text, currency) => {
  expect(parseAmount(text, currency)).toBeNull()
})

// \u00a0 is a space that keeps the currency and the number on one line.
test.each([
  [5_000_050, 'USD', 'USD\u00a050,000.50'],
  [5, 'USD', 'USD\u00a00.05'],
  [5_000_000, 'JPY', 'JPY\u00a05,000,000'],
  [12_000_125, 'KWD', 'KWD\u00a012,000.125'],
])('%i in the smallest unit of %s is shown as %s', (amount, currency, expected) => {
  expect(formatMoney(amount, currency)).toBe(expected)
})
