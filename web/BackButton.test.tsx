import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { ashaDetails } from '../test/employee.ts'
import { fakeApi, openPage } from '../test/page.tsx'

const open = async (link: string) => userEvent.click(await screen.findByRole('link', { name: link }))
const goBack = async () => userEvent.click(await screen.findByRole('button', { name: 'Back' }))

test('Back returns to the employee and then to the same search, without opening a saved form again', async () => {
  fakeApi({
    'GET /api/employees?search=asha': () => Response.json({ employees: [ashaDetails], total: 1 }),
    'GET /api/employees/7': () => Response.json(ashaDetails),
    'POST /api/employees/7/salaries': () => Response.json({ nextSalary: null }, { status: 201 }),
  })
  openPage('/employees?search=asha')
  await open('Asha Rao')

  await open('Change salary')
  await goBack()
  await screen.findByRole('heading', { name: 'Salary history' })

  await open('Change salary')
  await userEvent.click(await screen.findByRole('button', { name: 'Save' }))
  await screen.findByText('The salary is saved.')
  await goBack() // the employee again, as they were opened from the list
  await expect.poll(() => screen.queryByText('The salary is saved.')).toBeNull()
  screen.getByRole('heading', { name: 'Salary history' })

  await goBack()
  await screen.findByText('1 employee')
  expect(screen.getByLabelText<HTMLInputElement>('Name or email').value).toBe('asha')
  expect(screen.queryByRole('button', { name: 'Back' })).toBeNull() // this page is in the menu
})

test('on a page opened from a link outside the app, Back opens the employee list', async () => {
  fakeApi({
    'GET /api/employees': () => Response.json({ employees: [], total: 0 }),
    'GET /api/employees/7': () => Response.json(ashaDetails),
  })
  openPage('/employees/7')

  await goBack()

  await screen.findByRole('heading', { name: 'Employees' })
})
