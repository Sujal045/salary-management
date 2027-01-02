import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { fakeApi, openPage } from '../test/page.tsx'

test('the page shows its name and says that the data is made up', () => {
  fakeApi({ 'GET /api/employees': () => Response.json({ employees: [], total: 0 }) })
  openPage('/')

  expect(screen.queryByText('Employee Salary Management')).not.toBeNull()
  expect(screen.queryByText(/made-up data/i)).not.toBeNull()
})
