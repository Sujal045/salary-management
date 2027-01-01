import path from 'node:path'
import express from 'express'
import { handleUnexpectedError } from './errors.ts'

const builtPage = path.join(import.meta.dirname, '../dist')

export function createApp(webFolder = builtPage) {
  const app = express()

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  app.use('/api', (_request, response) => {
    response.status(404).json({ message: 'Not found' })
  })

  // The page decides what to show for its own addresses, so every one of them gets the same file.
  app.use(express.static(webFolder))
  app.get('/{*address}', (_request, response) => {
    response.sendFile('index.html', { root: webFolder })
  })

  app.use(handleUnexpectedError)

  return app
}
