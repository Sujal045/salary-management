import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { ashaDetails } from '../test/employee.ts'
import { fakeApi, openPage } from '../test/page.tsx'

const box = (name: string) => screen.findByLabelText<HTMLInputElement>(name)

async function fillIn() {
  await userEvent.type(await box('Name'), 'Asha Rao')
  await userEvent.type(await box('Email'), 'asha.rao@example.com')
  await userEvent.selectOptions(await box('Country'), 'India')
  await userEvent.selectOptions(await box('Department'), 'Engineering')
  await userEvent.selectOptions(await box('Job title'), 'Software Engineer')
  await userEvent.type(await box('Joining date'), '2026-01-01')
  await userEvent.type(await box('Starting salary'), '50000.50')
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }))

test('an employee is added from the list, and then shown', async () => {
  const fetch = fakeApi({
    'GET /api/employees': () => Response.json({ employees: [], total: 0 }),
    'POST /api/employees': () => Response.json({ id: 7 }, { status: 201 }),
    'GET /api/employees/7': () => Response.json(ashaDetails),
  })
  openPage('/employees')

  await userEvent.click(await screen.findByRole('link', { name: 'Add employee' }))
  await fillIn()
  expect(screen.queryByText('Yearly, before tax, in INR')).not.toBeNull()
  await save()

  await screen.findByRole('heading', { name: 'Asha Rao' })
  const sent = fetch.mock.calls.find(([, options]) => options?.method === 'POST')![1]!
  expect(JSON.parse(String(sent.body))).toEqual({
    name: 'Asha Rao',
    email: 'asha.rao@example.com',
    country: 'India',
    department: 'Engineering',
    jobTitle: 'Software Engineer',
    joinedOn: '2026-01-01',
    amount: '50000.50',
  })
})

test('each mistake is shown beside its field, and nothing typed is lost', async () => {
  const problems = [
    { field: 'email', message: 'Another employee uses this email.' },
    { field: 'amount', message: 'Enter a salary above zero.' },
  ]
  fakeApi({ 'POST /api/employees': () => Response.json({ message: 'Wrong', problems }, { status: 400 }) })
  openPage('/employees/new')
  await fillIn()
  await save()

  await screen.findByRole('textbox', { name: 'Email', description: 'Another employee uses this email.' })
  screen.getByRole('textbox', { name: 'Starting salary', description: /Enter a salary above zero/ })
  screen.getByRole('textbox', { name: 'Name', description: '' })

  expect(document.activeElement).toBe(await box('Email')) // the first mistake
  expect((await box('Name')).value).toBe('Asha Rao')
  expect((await box('Country')).value).toBe('India')
  expect((await box('Starting salary')).value).toBe('50000.50')
})
