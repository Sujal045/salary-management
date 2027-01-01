import { expect, test } from 'vitest'
import { parseAmount } from './money.ts'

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
