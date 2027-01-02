import { decimalsOf } from './money.ts'

// Fixed on purpose, so the figures change only when pay changes.
// Source: https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml
export const ratesFrom = '2026-12-31'

/** How much of each currency one euro buys, exactly as published. Kept as text, like every amount HR types. */
const perEuro: Record<string, string> = {
  EUR: '1',
  GBP: '0.83300',
  INR: '99.0043',
  JPY: '172.11',
  SGD: '1.3794',
  USD: '1.0585',
}

/** Converts an amount to US dollars. Both amounts are in minor units, such as cents. Half a cent is rounded up. */
export function toDollars(amount: number, currency: string): number {
  // BigInt counts in whole numbers of any size, so nothing is lost before the one rounding at the end.
  const dollars = BigInt(amount) * wholeRate('USD') * minorUnits('USD')
  const divisor = wholeRate(currency) * minorUnits(currency)
  return Number((2n * dollars + divisor) / (2n * divisor))
}

/** The rate without its decimal point, moved 6 places for every currency. */
function wholeRate(currency: string) {
  const [whole, fraction = ''] = perEuro[currency].split('.')
  return BigInt(whole + fraction.padEnd(6, '0'))
}

/** How many minor units make one: 100 for USD, 1 for JPY. */
function minorUnits(currency: string) {
  return 10n ** BigInt(decimalsOf(currency))
}
