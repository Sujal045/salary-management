import path from 'node:path'
import request from 'supertest'
import { expect, test } from 'vitest'
import { createApp } from './app.ts'
import type { Database } from './employee-repository.ts'

// Nothing in this file reads the database, so it gets an empty object.
const options = { db: {} as Database, today: () => '2026-07-01' }

test('the health check says the server is running', async () => {
  const response = await request(createApp(options)).get('/api/health')

  expect(response.status).toBe(200)
  expect(response.body).toEqual({ status: 'ok' })
})

test('an unknown API address gives a 404 as JSON', async () => {
  const response = await request(createApp(options)).get('/api/nothing-here')

  expect(response.status).toBe(404)
  expect(response.body).toEqual({ message: 'Not found' })
})

test.each(['/', '/employees/42'])('the address %s gives the web page, also after a refresh', async (address) => {
  const webFolder = path.join(import.meta.dirname, '../test/page')

  const response = await request(createApp({ ...options, webFolder })).get(address)

  expect(response.status).toBe(200)
  expect(response.text).toContain('This is the web page')
})
