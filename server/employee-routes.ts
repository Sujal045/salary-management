import { Router, type Response } from 'express'
import type { Checked } from './check-input.ts'
import type { Database } from './employee-repository.ts'
import { changeDetails, changeSalary, createEmployee, findEmployees, getEmployee } from './employee-service.ts'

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

  return routes
}

function sendNotFound(response: Response) {
  response.status(404).json({ message: 'This employee does not exist.' })
}

/** Sends the value, or a 400 with every problem and its field. */
function sendChecked<T>(response: Response, checked: Checked<T>) {
  if (checked.ok) response.json(checked.value)
  else response.status(400).json({ message: 'Please correct the marked fields.', problems: checked.problems })
}
