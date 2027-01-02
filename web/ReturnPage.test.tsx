import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { ashaDetails } from '../test/employee.ts'
import { fakeApi, openPage } from '../test/page.tsx'

const emailTaken = 'A current employee uses the same email. Change one of the two emails first.'

test('the return of someone who left is recorded with a new salary, after correcting the mistakes', async () => {
  const problems = [
    { field: 'amount', message: 'Enter a salary above zero.' },
    { field: 'email', message: emailTaken },
  ]
  const answers = [Response.json({ message: 'Wrong', problems }, { status: 400 }), Response.json({ id: 7 }, { status: 201 })]
  let current = { ...ashaDetails, leavingDate: '2026-06-30' as string | null, hasLeft: true }
  const fetch = fakeApi({
    'GET /api/employees/7': () => Response.json(current),
    'POST /api/employees/7/return': () => answers.shift()!,
  })
  openPage('/employees/7')
  await userEvent.click(await screen.findByRole('link', { name: 'Record return' }))

  await screen.findByText('Last day: 30 Jun 2026. Last salary: INR 60,000.00.')
  await userEvent.type(screen.getByLabelText('First day back'), '2026-07-01')
  const amount = screen.getByLabelText('New salary')
  await userEvent.type(amount, '0')
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  await screen.findByRole('textbox', { name: 'New salary', description: /above zero/ })
  expect(screen.getByRole('alert').textContent).toBe(emailTaken) // no field on this page shows the email

  await userEvent.type(amount, '{Backspace}65000')
  current = ashaDetails
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  await screen.findByText('The return is saved.')
  expect(screen.queryByRole('link', { name: 'Record return' })).toBeNull()
  const sent = fetch.mock.calls.filter(([, options]) => options?.method === 'POST')[1][1]!
  expect(JSON.parse(String(sent.body))).toEqual({ returnDate: '2026-07-01', amount: '65000' })
})

test('a large change in salary is confirmed before a return is saved', async () => {
  const question = 'The new salary is 900% more than the salary it replaces.'
  const problems = [{ field: 'confirmed', message: question }]
  const answers = [Response.json({ message: 'Wrong', problems }, { status: 400 }), Response.json({ id: 7 }, { status: 201 })]
  const fetch = fakeApi({
    'GET /api/employees/7': () => Response.json({ ...ashaDetails, leavingDate: '2026-06-30', hasLeft: true }),
    'POST /api/employees/7/return': () => answers.shift()!,
  })
  openPage('/employees/7/return')
  await userEvent.type(await screen.findByLabelText('New salary'), '600000')
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect((await screen.findByRole('alert')).textContent).toBe(question)
  await userEvent.click(screen.getByRole('button', { name: 'Save anyway' }))

  await screen.findByText('The return is saved.')
  const sent = fetch.mock.calls.filter(([, options]) => options?.method === 'POST')[1][1]!
  expect(JSON.parse(String(sent.body))).toMatchObject({ amount: '600000', confirmed: 'yes' })
})
