import { Router } from 'express'
import type { Database } from './employee-repository.ts'

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function insightRoutes(db: Database, today: () => string) {
  const routes = Router()

  routes.get('/countries', (_request, response) => {
    response.json([])
  })

  return routes
}
