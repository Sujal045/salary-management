import express from 'express'
import request from 'supertest'
import { expect, test, vi } from 'vitest'
import { createApp } from './app.ts'
import type { Database } from './employee-repository.ts'
import { handleUnexpectedError } from './errors.ts'

test('an unexpected error is logged, and the user sees no details', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const error = new Error('cannot reach database db.internal')
  const app = express()
  app.get('/', () => {
    throw error
  })
  app.use(handleUnexpectedError)

  const response = await request(app).get('/')

  expect(response.status).toBe(500)
  expect(response.body).toEqual({ message: 'Something went wrong. Please try again.' })
  expect(log).toHaveBeenCalledWith(error)
})

test('a broken web address is the sender’s mistake, so it gives a 400 and not a 500', async () => {
  const response = await request(createApp({ db: {} as Database, today: () => '2026-07-01' })).get('/%zz')

  expect(response.status).toBe(400)
  expect(response.body).toEqual({ message: 'The request is not valid.' })
})
