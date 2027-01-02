import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { ashaDetails } from '../test/employee.ts'
import { fakeApi, openPage } from '../test/page.tsx'

test('the details of an employee are changed, but not the country', async () => {
  const fetch = fakeApi({
    'GET /api/employees/7': () => Response.json(ashaDetails),
    'PUT /api/employees/7': () => Response.json({ id: 7 }),
  })
  openPage('/employees/7')
  await userEvent.click(await screen.findByRole('link', { name: 'Edit details' }))

  const country = await screen.findByLabelText<HTMLInputElement>('Country')
  expect(country.value).toBe('India')
  await userEvent.type(country, 'X')
  expect(screen.queryByLabelText('Starting salary')).toBeNull()

  await userEvent.type(screen.getByLabelText('Name'), '-Mehta')
  await userEvent.selectOptions(screen.getByLabelText('Department'), 'People')
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  await screen.findByRole('heading', { name: 'Salary history' }) // back on the employee's page
  const sent = fetch.mock.calls.find(([, options]) => options?.method === 'PUT')![1]!
  expect(JSON.parse(String(sent.body))).toEqual({
    name: 'Asha Rao-Mehta',
    email: 'asha.rao@example.com',
    country: 'India',
    department: 'People',
    jobTitle: 'Software Engineer',
    joinedOn: '2026-01-01',
  })
})
