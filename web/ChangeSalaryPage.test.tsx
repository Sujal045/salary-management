import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { ashaDetails } from '../test/employee.ts'
import { fakeApi, openPage } from '../test/page.tsx'

const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }))

test('a salary is changed from the page of the employee, after correcting a mistake', async () => {
  const problems = [{ field: 'amount', message: 'Enter the salary in INR as a plain number, such as 50000.' }]
  const answers = [
    Response.json({ message: 'Please correct the marked fields.', problems }, { status: 400 }),
    Response.json({ nextSalary: null }, { status: 201 }),
  ]
  const fetch = fakeApi({
    'GET /api/employees/7': () => Response.json(ashaDetails),
    'POST /api/employees/7/salaries': () => answers.shift()!,
  })
  openPage('/employees/7')

  await userEvent.click(await screen.findByRole('link', { name: 'Change salary' }))
  await screen.findByText('Current salary: INR\u00a060,000.00, from 1 Jun 2026')
  const amount = screen.getByLabelText<HTMLInputElement>('New salary')
  await userEvent.type(amount, '65,000')
  await userEvent.type(screen.getByLabelText('Starts on'), '2026-07-01')
  await userEvent.type(screen.getByLabelText('Reason'), 'Promotion')
  await save()

  await screen.findByRole('textbox', { name: 'New salary', description: /in INR as a plain number/ })
  expect(document.activeElement).toBe(amount)
  expect(amount.value).toBe('65,000')

  await userEvent.clear(amount)
  await userEvent.type(amount, '65000')
  await save()

  await screen.findByRole('heading', { name: 'Salary history' }) // back on the employee's page
  const sent = fetch.mock.calls.filter(([, options]) => options?.method === 'POST')[1][1]!
  expect(JSON.parse(String(sent.body))).toEqual({ amount: '65000', effectiveDate: '2026-07-01', reason: 'Promotion' })
})
