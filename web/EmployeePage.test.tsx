import { screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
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
  const cells = rows.map((row) => Array.from(row.children, (cell) => cell.textContent).slice(0, 4))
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

test('a planned raise is cancelled from the history, and HR sees when that fails', async () => {
  const notPlanned = 'Only a planned raise can be cancelled, not a starting salary.'
  const problems = [{ field: 'salary', message: notPlanned }]
  const [plannedRaise, ...others] = ashaDetails.salaries
  const cancelled = { ...plannedRaise, cancelled: true, canCancel: false, status: 'cancelled' as const }
  const answers = [Response.json({ message: 'Wrong', problems }, { status: 400 }), Response.json({ id: 4 })]
  let current = ashaDetails
  fakeApi({
    'GET /api/employees/7': () => Response.json(current),
    'POST /api/employees/7/salaries/4/cancel': () => answers.shift()!,
  })
  openPage('/employees/7')

  // The only button of this kind: the other four entries are not planned raises.
  await userEvent.click(await screen.findByRole('button', { name: /^Cancel raise/ }))
  expect((await screen.findByRole('alert')).textContent).toBe(notPlanned)

  current = { ...ashaDetails, salaries: [cancelled, ...others] }
  await userEvent.click(screen.getByRole('button', { name: 'Cancel raise from 1 Dec 2026' }))

  await screen.findByText('The raise from 1 Dec 2026 is cancelled.')
  await waitFor(() => expect(screen.queryByRole('button', { name: /^Cancel raise/ })).toBeNull())
  expect(screen.queryAllByText('Cancelled')).toHaveLength(2)
})

test('the salary of someone who has left is their last one, not their current one', async () => {
  const gone = { ...ashaDetails, leavingDate: '2026-06-30', hasLeft: true }
  fakeApi({ 'GET /api/employees/7': () => Response.json(gone) })
  openPage('/employees/7')

  await screen.findByRole('cell', { name: 'Last' })
  expect(screen.queryByText('Current')).toBeNull()

  await userEvent.click(screen.getByRole('link', { name: 'Change salary' }))
  await screen.findByText('Last salary: INR 60,000.00, from 1 Jun 2026')
})
