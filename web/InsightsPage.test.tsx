import { screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { ashaDetails } from '../test/employee.ts'
import { fakeApi, openPage } from '../test/page.tsx'
import type { CountryPay, FarFromMedian, JobTitlePay } from '../server/insight-service.ts'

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
  fakeApi({
    'GET /api/insights/countries': () => Response.json([japan]),
    'GET /api/insights/far-from-median': () => Response.json([]),
  })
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

test('after choosing a country, pay is shown by job title, and small groups are marked', async () => {
  const figures = { currency: 'JPY', median: 6_000_000, average: 6_500_000 }
  const accountants: JobTitlePay = { ...figures, jobTitle: 'Accountant', people: 12, total: 78_000_000, tooSmallToCompare: false }
  const lawyers: JobTitlePay = { ...figures, jobTitle: 'Legal Counsel', people: 4, total: 26_000_000, tooSmallToCompare: true }
  fakeApi({
    'GET /api/insights/countries': () => Response.json([japan]),
    'GET /api/insights/far-from-median': () => Response.json([]),
    'GET /api/insights/job-titles?country=Japan': () => Response.json([accountants, lawyers]),
  })
  openPage('/insights')

  await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Country' }), 'Japan')

  expect(await rowsOf('Pay by job title')).toEqual([
    ['Job title', 'People', 'Median', 'Average', 'Yearly total'],
    ['Accountant', '12', 'JPY\u00a06,000,000', 'JPY\u00a06,500,000', 'JPY\u00a078,000,000'],
    ['Legal Counsel Small group', '4', 'JPY\u00a06,000,000', 'JPY\u00a06,500,000', 'JPY\u00a026,000,000'],
  ])
})

test('people paid far from the median are listed, and each one can be opened', async () => {
  const job = { country: 'India', jobTitle: 'Software Engineer', currency: 'INR', median: 10_000_000 }
  const far: FarFromMedian[] = [
    { ...job, id: 8, name: 'Ben Hall', amount: 16_230_000, percentFromMedian: 62.3 },
    { ...job, id: 7, name: 'Asha Rao', amount: 5_500_000, percentFromMedian: -45 },
  ]
  fakeApi({
    'GET /api/insights/countries': () => Response.json([japan]),
    'GET /api/insights/far-from-median': () => Response.json(far),
    'GET /api/employees/7': () => Response.json(ashaDetails),
  })
  openPage('/insights')

  expect(await rowsOf('Paid far from the median')).toEqual([
    ['Name', 'Country', 'Job title', 'Salary', 'Median', 'Difference'],
    ['Ben Hall', 'India', 'Software Engineer', 'INR\u00a0162,300.00', 'INR\u00a0100,000.00', '62.3% above'],
    ['Asha Rao', 'India', 'Software Engineer', 'INR\u00a055,000.00', 'INR\u00a0100,000.00', '45% below'],
  ])
  expect(screen.queryByText('2 people')).not.toBeNull()

  await userEvent.click(screen.getByRole('link', { name: 'Asha Rao' }))
  await screen.findByRole('heading', { name: 'Salary history' })
})
