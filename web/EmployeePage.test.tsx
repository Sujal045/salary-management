import { screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { ashaDetails } from '../test/employee.ts'
import { fakeApi, openPage } from '../test/page.tsx'

test('one employee is shown with their details and every salary entry', async () => {
  fakeApi({ 'GET /api/employees/7': () => Response.json(ashaDetails) })
  openPage('/employees/7')

  await screen.findByRole('heading', { name: 'Asha Rao' })
  for (const detail of ['asha.rao@example.com', 'India', 'Engineering', 'Software Engineer']) {
    expect(screen.queryByText(detail)).not.toBeNull()
  }

  const [, ...rows] = within(screen.getByRole('table')).getAllByRole('row')
  const cells = rows.map((row) => Array.from(row.children, (cell) => cell.textContent))
  expect(cells).toEqual([
    ['1 Dec 2026', 'INR\u00a070,000.00', 'Planned', 'Yearly raise'],
    ['1 Aug 2026', 'INR\u00a065,000.00', 'Cancelled', 'Raise'],
    ['1 Jun 2026', 'INR\u00a060,000.00', 'Current', 'Correction'],
    ['1 Jun 2026', 'INR\u00a0600,000.00', 'Corrected', 'Raise'],
    ['1 Jan 2026', 'INR\u00a050,000.00', 'Past', 'Starting salary'],
  ])
})

test('a last day is shown, and someone who has left is marked', async () => {
  const gone = { ...ashaDetails, leavingDate: '2026-06-30', hasLeft: true }
  fakeApi({ 'GET /api/employees/7': () => Response.json(gone) })
  openPage('/employees/7')

  await screen.findByText('30 Jun 2026')
  expect(screen.queryByText('Left')).not.toBeNull()
})
