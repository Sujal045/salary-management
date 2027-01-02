import { screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { fakeApi, openPage } from '../test/page.tsx'
import type { EmployeeList } from '../server/employee-service.ts'

const asha: EmployeeList['employees'][number] = {
  id: 7,
  name: 'Asha Rao',
  email: 'asha.rao@example.com',
  country: 'India',
  department: 'Engineering',
  jobTitle: 'Software Engineer',
  joinedOn: '2026-01-01',
  leavingDate: null,
  hasLeft: false,
  currentSalary: { amount: 5_000_050, currency: 'INR' },
}
const ben = { ...asha, id: 8, name: 'Ben Hall', leavingDate: '2026-06-30', hasLeft: true }
const cara = { ...asha, id: 9, name: 'Cara Diaz', currentSalary: null }

const answer = (list: EmployeeList) => () => Response.json(list)

/** The text of each cell, for the row of one employee. */
async function rowOf(name: string) {
  const row = (await screen.findByRole('link', { name })).closest('tr')!
  return within(row)
    .getAllByRole('cell')
    .map((cell) => cell.textContent)
}

test('the list shows each employee with their current salary, and marks who has left', async () => {
  fakeApi({ 'GET /api/employees': answer({ employees: [asha, ben, cara], total: 1203 }) })
  openPage('/employees')

  expect(await rowOf('Asha Rao')).toEqual([
    'Asha Rao',
    'India',
    'Engineering',
    'Software Engineer',
    'INR\u00a050,000.50',
  ])
  expect((await rowOf('Ben Hall'))[0]).toBe('Ben Hall Left')
  expect((await rowOf('Cara Diaz'))[4]).toBe('None yet')
  expect(screen.queryByText('1,203 employees')).not.toBeNull()
})

test('the next and previous pages can be opened', async () => {
  fakeApi({
    'GET /api/employees': answer({ employees: [asha], total: 26 }),
    'GET /api/employees?page=2': answer({ employees: [ben], total: 26 }),
    'GET /api/employees?page=1': answer({ employees: [asha], total: 26 }),
  })
  openPage('/employees')

  await userEvent.click(await screen.findByRole('link', { name: 'Next' }))
  await rowOf('Ben Hall')
  expect(screen.queryByText('Page 2 of 2')).not.toBeNull()
  expect(screen.queryByRole('link', { name: 'Next' })).toBeNull()

  await userEvent.click(screen.getByRole('link', { name: 'Previous' }))
  await rowOf('Asha Rao')
  expect(screen.queryByRole('link', { name: 'Previous' })).toBeNull()
})

const searchBox = () => screen.getByRole<HTMLInputElement>('searchbox', { name: 'Name or email' })
const choice = (name: string) => screen.getByRole<HTMLSelectElement>('combobox', { name })

test('a search and a filter work together, and start again at the first page', async () => {
  fakeApi({
    'GET /api/employees?page=2': answer({ employees: [ben], total: 26 }),
    'GET /api/employees?search=rao': answer({ employees: [asha, cara], total: 2 }),
    'GET /api/employees?search=rao&jobTitle=Software+Engineer': answer({ employees: [asha], total: 1 }),
  })
  openPage('/employees?page=2')
  await rowOf('Ben Hall')

  await userEvent.type(searchBox(), 'rao{Enter}')
  await rowOf('Cara Diaz')
  expect(screen.queryByText('Page 1 of 1')).not.toBeNull()

  await userEvent.selectOptions(choice('Job title'), 'Software Engineer')
  await screen.findByText('1 employee')
  await rowOf('Asha Rao')
})

test('the search form always shows the search in the address', async () => {
  fakeApi({
    'GET /api/employees?search=rao&country=India&department=Engineering': answer({ employees: [asha], total: 1 }),
    'GET /api/employees': answer({ employees: [asha, ben], total: 2 }),
  })
  openPage('/employees?search=rao&country=India&department=Engineering')
  await rowOf('Asha Rao')

  expect(searchBox().value).toBe('rao')
  expect(choice('Country').value).toBe('India')
  expect(choice('Department').value).toBe('Engineering')

  await userEvent.click(screen.getByRole('link', { name: 'Employee Salary Management' }))
  await rowOf('Ben Hall')
  expect(searchBox().value).toBe('')
  expect(choice('Country').value).toBe('')
})
