import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { expect, test } from '@playwright/test'
import { createApp } from '../../server/app.ts'
import { createTestDatabase } from '../database.ts'
import { addPerson } from '../people.ts'

let server: Server
let address: string

// The real server and the built page, on a database inside this test. The live data is never used.
test.beforeAll(async () => {
  const db = await createTestDatabase()
  await addPerson(db, { name: 'Asha Rao' })
  await addPerson(db, { name: 'Ben Hall' })
  server = createApp({ db, today: () => '2026-07-01' }).listen(0) // 0 means any free port
  await new Promise((resolve) => server.once('listening', resolve))
  address = `http://localhost:${(server.address() as AddressInfo).port}`
})

test.afterAll(() => server.close())

test('HR finds an employee, corrects a typing mistake in a raise, and sees the new salary in the history', async ({ page }) => {
  await page.goto(address)
  await page.getByLabel('Name or email').fill('asha')
  await page.getByRole('button', { name: 'Search' }).click()
  await expect(page.getByText('1 employee', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Asha Rao' }).click()

  await page.getByRole('link', { name: 'Change salary' }).click()
  await page.getByLabel('New salary').fill('650000') // one zero too many
  await page.getByLabel('Starts on').fill('2026-07-01')
  await page.getByLabel('Reason').fill('Promotion')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('alert')).toContainText('1,200% more than the INR 50,000.00 it replaces')

  await page.getByLabel('New salary').fill('65000')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('alert')).toContainText('30% more')
  await page.getByRole('button', { name: 'Save anyway' }).click()

  await expect(page.getByText('The salary is saved.')).toBeVisible()
  const history = page.getByRole('table').getByRole('row')
  await expect(history.nth(1)).toContainText(/1 Jul 2026.*65,000\.00.*Current.*Promotion/)
  await expect(history.nth(2)).toContainText(/1 Jan 2026.*50,000\.00.*Past.*Starting salary/)
})
