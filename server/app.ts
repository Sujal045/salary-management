import path from 'node:path'
import express from 'express'
import { handleUnexpectedError } from './errors.ts'

const builtPage = path.join(import.meta.dirname, '../dist')

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function createApp(webFolder = builtPage) {
  const app = express()

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  app.use('/api', (_request, response) => {
    response.status(404).json({ message: 'Not found' })
  })

  app.use(handleUnexpectedError)

  return app
}
