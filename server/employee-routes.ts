import { Router } from 'express'
import type { Database } from './employee-repository.ts'

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function employeeRoutes(db: Database, today: () => string) {
  const routes = Router()

  routes.get('/', (_request, response) => {
    response.json({ employees: [], total: 0 })
  })

  return routes
}
