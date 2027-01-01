import { Router, type Response } from 'express'
import type { Checked } from './check-input.ts'
import type { Database } from './employee-repository.ts'
import { findEmployees } from './employee-service.ts'

export function employeeRoutes(db: Database, today: () => string) {
  const routes = Router()

  routes.get('/', async (request, response) => {
    sendChecked(response, await findEmployees(db, request.query, today()))
  })

  return routes
}

/** Sends the value, or a 400 with every problem and its field. */
function sendChecked<T>(response: Response, checked: Checked<T>) {
  if (checked.ok) response.json(checked.value)
  else response.status(400).json({ message: 'Please correct the marked fields.', problems: checked.problems })
}
