import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { fakeApi, openPage } from '../test/page.tsx'

test('the page shows its name and says that the data is made up', () => {
  fakeApi({ 'GET /api/employees': () => Response.json({ employees: [], total: 0 }) })
  openPage('/')

  expect(screen.queryByText('Employee Salary Management')).not.toBeNull()
  expect(screen.queryByText(/made-up data/i)).not.toBeNull()
})

test('the menu opens the employees and the insights, and marks where HR is', async () => {
  fakeApi({
    'GET /api/employees': () => Response.json({ employees: [], total: 0 }),
    'GET /api/insights/countries': () => Response.json([]),
    'GET /api/insights/far-from-median': () => Response.json([]),
  })
  openPage('/employees')
  const isMarked = (name: string) => screen.getByRole('link', { name }).getAttribute('aria-current') === 'page'

  await userEvent.click(screen.getByRole('link', { name: 'Insights' }))
  screen.getByRole('heading', { name: 'Insights' })
  expect([isMarked('Employees'), isMarked('Insights')]).toEqual([false, true])

  await userEvent.click(screen.getByRole('link', { name: 'Employees' }))
  screen.getByRole('heading', { name: 'Employees' })
  expect([isMarked('Employees'), isMarked('Insights')]).toEqual([true, false])
})
