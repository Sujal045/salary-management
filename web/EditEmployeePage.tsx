import { useParams } from 'react-router'
import type { EmployeeDetails } from '../server/employee-service.ts'
import { EmployeeForm } from './EmployeeForm.tsx'
import { NotLoaded } from './Messages.tsx'
import { useApi } from './use-api.ts'

export function EditEmployeePage() {
  const { id } = useParams()
  const { data: employee, message } = useApi<EmployeeDetails>(`/api/employees/${id}`)
  if (!employee) return <NotLoaded message={message} />

  return (
    <>
      <h1 className="text-2xl font-semibold">Edit {employee.name}</h1>
      <EmployeeForm employee={employee} />
    </>
  )
}
