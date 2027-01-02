import { Router, type Response } from 'express'
import type { Database } from './employee-repository.ts'
import { changeDetails, changeSalary, createEmployee, findEmployees, getEmployee } from './employee-service.ts'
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
    const checked = await changeDetails(db, request.params.id, request.body ?? {}, today())
    if (checked) sendChecked(response, checked)
    else sendNotFound(response)
  })

  routes.post('/:id/salaries', async (request, response) => {
    const checked = await changeSalary(db, request.params.id, request.body ?? {}, today())
    if (checked) sendChecked(response.status(201), checked)
    else sendNotFound(response)
  })

  routes.put('/:id/leaving-date', async (request, response) => {
    const checked = await recordLeaving(db, request.params.id, request.body ?? {}, today())
    if (checked) sendChecked(response, checked)
    else sendNotFound(response)
  })

  routes.delete('/:id/leaving-date', async (request, response) => {
    const checked = await removeLeaving(db, request.params.id, today())
    if (checked) sendChecked(response, checked)
    else sendNotFound(response)
  })

  routes.post('/:id/return', async (request, response) => {
    const checked = await recordReturn(db, request.params.id, request.body ?? {}, today())
    if (checked) sendChecked(response.status(201), checked)
    else sendNotFound(response)
  })

  return routes
}

function sendNotFound(response: Response) {
  response.status(404).json({ message: 'This employee does not exist.' })
}
