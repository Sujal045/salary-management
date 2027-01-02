import { useNavigate, useParams } from 'react-router'
import { countries } from '../shared/lists.ts'
import { formatMoney } from '../shared/money.ts'
import type { EmployeeDetails } from '../server/employee-service.ts'
import { formatDate } from './format-date.ts'
import { TextField } from './FormField.tsx'
import { NotLoaded } from './Messages.tsx'
import { SaveSalary } from './SaveSalary.tsx'
import { useApi } from './use-api.ts'
import { useForm } from './use-form.ts'

export function ReturnPage() {
  const { id } = useParams()
  const { data: employee, message } = useApi<EmployeeDetails>(`/api/employees/${id}`)
  if (!employee) return <NotLoaded message={message} />

  const { leavingDate, currentSalary } = employee
  return (
    <>
      <h1 className="text-2xl font-semibold">Return of {employee.name}</h1>
      <p className="mt-2">
        {leavingDate && `Last day: ${formatDate(leavingDate)}.`}
        {currentSalary && ` Last salary: ${formatMoney(currentSalary.amount, currentSalary.currency)}.`}
      </p>
      <ReturnForm employee={employee} />
    </>
  )
}

function ReturnForm({ employee }: { employee: EmployeeDetails }) {
  const navigate = useNavigate()
  const { formProps, problemOf, message, isSaving } = useForm('POST', `/api/employees/${employee.id}/return`, () =>
    navigate(`/employees/${employee.id}`, { replace: true, state: { notice: 'The return is saved.' } }),
  )

  return (
    <form {...formProps} className="mt-4 grid max-w-md gap-4">
      <TextField
        label="First day back"
        name="returnDate"
        type="date"
        hint="Today or earlier. Record a return once it has happened."
        problem={problemOf('returnDate')}
      />
      <TextField
        label="New salary"
        name="amount"
        inputMode="decimal"
        hint={`Yearly, before tax, in ${countries[employee.country]}`}
        problem={problemOf('amount')}
      />
      {/* The email is not on this page, so a problem with it is shown here. */}
      <SaveSalary question={problemOf('confirmed')} message={problemOf('email') ?? message} isSaving={isSaving} />
    </form>
  )
}
