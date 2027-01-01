import express from 'express'
import request from 'supertest'
import { expect, test, vi } from 'vitest'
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
