import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { App } from './App.tsx'

test('the page shows its name and says that the data is made up', () => {
  render(<App />)

  expect(screen.queryByRole('heading', { name: 'Employee Salary Management' })).not.toBeNull()
  expect(screen.queryByText(/made-up data/i)).not.toBeNull()
})
