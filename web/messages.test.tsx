import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { fakeApi, openPage } from '../test/page.tsx'

const unreachable = 'The server can’t be reached. Check your connection and try again.'

function fail(): Response {
  throw new TypeError('Failed to fetch')
}

test('the page says that it is loading until the answer arrives', async () => {
  const { promise, resolve } = Promise.withResolvers<Response>()
  fakeApi({ 'GET /api/employees': () => promise })
  openPage('/employees')

  expect((await screen.findByRole('status')).textContent).toBe('Loading…')
  resolve(Response.json({ employees: [], total: 0 }))
  await screen.findByText('No employees match this search.')
  expect(screen.queryByText('Loading…')).toBeNull()
})

test.each([
  ['the server can’t be reached', fail, unreachable],
  ['the server is starting and answers with a page', () => new Response('<html>', { status: 502 }), unreachable],
  ['the server has a problem', () => Response.json({ message: 'Something went wrong.' }, { status: 500 }), 'Something went wrong.'],
])('the list says when %s', async (_case, answer, message) => {
  fakeApi({ 'GET /api/employees': answer })
  openPage('/employees')

  expect((await screen.findByRole('alert')).textContent).toBe(message)
})

test('a filter in the address that does not exist is explained', async () => {
  const problems = [{ field: 'country', message: 'Choose a country from the list.' }]
  const answer = () => Response.json({ message: 'Please correct the marked fields.', problems }, { status: 400 })
  fakeApi({ 'GET /api/employees?country=Atlantis': answer })
  openPage('/employees?country=Atlantis')

  expect((await screen.findByRole('alert')).textContent).toBe('Choose a country from the list.')
})

test.each(['/employees/999', '/employees/999/edit'])('%s says that the employee does not exist', async (address) => {
  const message = 'This employee does not exist.'
  fakeApi({ 'GET /api/employees/999': () => Response.json({ message }, { status: 404 }) })
  openPage(address)

  expect((await screen.findByRole('alert')).textContent).toBe(message)
})

test('when saving fails, the page says so and keeps what was typed', async () => {
  fakeApi({ 'POST /api/employees': fail })
  openPage('/employees/new')
  await userEvent.type(screen.getByLabelText('Name'), 'Asha Rao')
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect((await screen.findByRole('alert')).textContent).toBe(unreachable)
  expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Asha Rao')
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Save' }).disabled).toBe(false)
})

test('an unknown address says that the page does not exist', () => {
  openPage('/nothing-here')

  expect(screen.queryByText('This page does not exist.')).not.toBeNull()
})
