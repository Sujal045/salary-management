/** How many decimals a currency has: 2 for USD, 0 for JPY, 3 for KWD. */
export function decimalsOf(currency: string): number {
  const format = new Intl.NumberFormat('en', { style: 'currency', currency })
  return format.resolvedOptions().maximumFractionDigits ?? 2
}

/**
 * Reads an amount typed by HR into whole minor units, such as cents. Gives null when it is not a valid amount.
 * It moves the decimal point in the text, because calculating with decimal numbers can lose a cent.
 */
export function parseAmount(text: string, currency: string): number | null {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(text.trim())
  if (!match) return null

  const [, whole, fraction = ''] = match
  const decimals = decimalsOf(currency)
  if (fraction.length > decimals) return null

  return Number(whole + fraction.padEnd(decimals, '0'))
}

/** Shows an amount with its currency code, such as "USD 50,000.50". */
export function formatMoney(amount: number, currency: string): string {
  const format = new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code' })
  // "5000050E-2" means 50000.50. Passing it as text keeps the amount exact.
  return format.format(`${amount}E-${decimalsOf(currency)}` as `${number}`)
}
