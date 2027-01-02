import path from 'node:path'
import express from 'express'
import type { Database } from './employee-repository.ts'
import { employeeRoutes } from './employee-routes.ts'
import { handleUnexpectedError } from './errors.ts'
import { insightRoutes } from './insight-routes.ts'

const builtPage = path.join(import.meta.dirname, '../dist')

type AppOptions = {
  db: Database
  // Gives today's date, such as "2026-04-01". Tests pass a fixed date.
  today: () => string
  webFolder?: string
}

export function createApp({ db, today, webFolder = builtPage }: AppOptions) {
  const app = express()
  app.use(express.json())

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' })
  })

  app.use('/api/employees', employeeRoutes(db, today))
  app.use('/api/insights', insightRoutes(db, today))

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
