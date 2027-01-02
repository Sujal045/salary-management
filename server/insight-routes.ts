import { Router } from 'express'
import type { Database } from './employee-repository.ts'
import { payByCountry } from './insight-repository.ts'

export function insightRoutes(db: Database, today: () => string) {
  const routes = Router()

  routes.get('/countries', async (_request, response) => {
    response.json(await payByCountry(db, today()))
  })

  return routes
}
