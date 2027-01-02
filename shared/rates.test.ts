import { expect, test } from 'vitest'
import { countries } from './lists.ts'
import { toDollars } from './rates.ts'

test.each([
  ['EUR', 100_000],
  ['GBP', 83_300],
  ['INR', 9_900_430],
  ['JPY', 172_110], // yen has no decimals, so this is the whole amount
  ['SGD', 137_940],
  ['USD', 105_850],
])('the %s worth 1,000 euros are 1,058.50 US dollars', (currency, amount) => {
  expect(toDollars(amount, currency)).toBe(105_850)
})

test('half a cent is rounded up', () => {
  expect(toDollars(1000, 'EUR')).toBe(1059) // 10.585 dollars
})

test('the currency of every country has a rate', () => {
  for (const currency of Object.values(countries)) expect(toDollars(100_000, currency)).toBeGreaterThan(0)
})
