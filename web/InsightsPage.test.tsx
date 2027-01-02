import { screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { fakeApi, openPage } from '../test/page.tsx'
import type { CountryPay } from '../server/insight-service.ts'

const japan: CountryPay = {
  country: 'Japan',
  currency: 'JPY',
  people: 1203,
  median: 6_000_000,
  average: 6_500_000,
  total: 7_819_500_000,
  inDollars: { median: 3_690_082, average: 3_997_589, total: 4_809_099_619, ratesFrom: '2026-12-31' },
}

/** The text of each cell in a table, row by row, with the headings first. */
async function rowsOf(table: string) {
  const rows = within(await screen.findByRole('table', { name: table })).getAllByRole('row')
  return rows.map((row) => Array.from(row.children, (cell) => cell.textContent))
}

test('pay by country shows the people, and the median before the average, in both currencies', async () => {
  fakeApi({ 'GET /api/insights/countries': () => Response.json([japan]) })
  openPage('/insights')

  expect(await rowsOf('Pay by country')).toEqual([
    ['Country', 'People', 'Median', 'Average', 'Yearly total'],
    [
      'Japan',
      '1,203',
      'JPY\u00a06,000,000 USD\u00a036,900.82',
      'JPY\u00a06,500,000 USD\u00a039,975.89',
      'JPY\u00a07,819,500,000 USD\u00a048,090,996.19',
    ],
  ])
  expect(screen.queryByText(/exchange rates of 31 Dec 2026/)).not.toBeNull()
})
