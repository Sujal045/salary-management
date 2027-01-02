import { Router, type Response } from 'express'
import type { Checked } from './check-input.ts'
import type { Database } from './employee-repository.ts'
import {
  cancelSalary,
  changeDetails,
  changeSalary,
  createEmployee,
  findEmployees,
  getEmployee,
} from './employee-service.ts'
import { recordLeaving, recordReturn, removeLeaving } from './leaving-service.ts'
import { sendChecked } from './send-checked.ts'

export function employeeRoutes(db: Database, today: () => string) {
  const routes = Router()

  routes.get('/', async (request, response) => {
    sendChecked(response, await findEmployees(db, request.query, today()))
  })

  routes.get('/:id', async (request, response) => {
    const employee = await getEmployee(db, request.params.id, today())
    if (employee) response.json(employee)
    else sendNotFound(response)
  })

  routes.post('/', async (request, response) => {
    sendChecked(response.status(201), await createEmployee(db, request.body ?? {}))
  })

  routes.put('/:id', async (request, response) => {
    sendFound(response, await changeDetails(db, request.params.id, request.body ?? {}, today()))
  })

  routes.post('/:id/salaries', async (request, response) => {
    sendFound(response.status(201), await changeSalary(db, request.params.id, request.body ?? {}, today()))
  })

  routes.post('/:id/salaries/:salaryId/cancel', async (request, response) => {
    sendFound(response, await cancelSalary(db, request.params.id, request.params.salaryId, today()))
  })

  routes.put('/:id/leaving-date', async (request, response) => {
    sendFound(response, await recordLeaving(db, request.params.id, request.body ?? {}, today()))
  })

  routes.delete('/:id/leaving-date', async (request, response) => {
    sendFound(response, await removeLeaving(db, request.params.id, today()))
  })

  routes.post('/:id/return', async (request, response) => {
    sendFound(response.status(201), await recordReturn(db, request.params.id, request.body ?? {}, today()))
  })

  return routes
}

/** Sends the answer, or a 404 when there is no such employee. */
function sendFound<T>(response: Response, checked: Checked<T> | undefined) {
  if (checked) sendChecked(response, checked)
  else sendNotFound(response)
}

function sendNotFound(response: Response) {
  response.status(404).json({ message: 'This employee does not exist.' })
}
