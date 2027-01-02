import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { ashaDetails } from '../test/employee.ts'
import { fakeApi, openPage } from '../test/page.tsx'

const click = async (role: 'link' | 'button', name: string) =>
  userEvent.click(await screen.findByRole(role, { name }))

test('a last day is recorded from the page of the employee, and HR is told which raises are cancelled', async () => {
  const fetch = fakeApi({
    'GET /api/employees/7': () => Response.json(ashaDetails),
    'PUT /api/employees/7/leaving-date': () => Response.json({ cancelledSalaries: [ashaDetails.salaries[0]] }),
  })
  openPage('/employees/7')

  await click('link', 'Record last day')
  await userEvent.type(await screen.findByLabelText('Last day at work'), '2026-11-30')
  await click('button', 'Save')

  await screen.findByText('The last day is saved. Cancelled: INR 70,000.00 from 1 Dec 2026.')
  const sent = fetch.mock.calls.find(([, options]) => options?.method === 'PUT')![1]!
  expect(JSON.parse(String(sent.body))).toEqual({ leavingDate: '2026-11-30' })
})
