import { Router } from 'express'
import type { Database } from './employee-repository.ts'
import { payByCountry } from './insight-repository.ts'
import { findPaidFarFromMedian, findPayByJobTitle } from './insight-service.ts'
import { sendChecked } from './send-checked.ts'

export function insightRoutes(db: Database, today: () => string) {
  const routes = Router()

  routes.get('/countries', async (_request, response) => {
    response.json(await payByCountry(db, today()))
  })

  routes.get('/job-titles', async (request, response) => {
    sendChecked(response, await findPayByJobTitle(db, request.query, today()))
  })

  routes.get('/far-from-median', async (_request, response) => {
    response.json(await findPaidFarFromMedian(db, today()))
  })

  return routes
}
