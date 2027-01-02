import { useNavigate, useParams } from 'react-router'
import { formatMoney } from '../shared/money.ts'
import type { EmployeeDetails } from '../server/employee-service.ts'
import type { SavedLeaving } from '../server/leaving-service.ts'
import { Button } from './components/ui/button.tsx'
import { formatDate } from './format-date.ts'
import { TextField } from './FormField.tsx'
import { ErrorMessage, NotLoaded } from './Messages.tsx'
import { useApi } from './use-api.ts'
import { useForm } from './use-form.ts'

export function LeavingPage() {
  const { id } = useParams()
  const { data: employee, message } = useApi<EmployeeDetails>(`/api/employees/${id}`)
  if (!employee) return <NotLoaded message={message} />

  return (
    <>
      <h1 className="text-2xl font-semibold">Last day of {employee.name}</h1>
      <LeavingForm employee={employee} />
    </>
  )
}

function LeavingForm({ employee }: { employee: EmployeeDetails }) {
  const navigate = useNavigate()
  const { formProps, problemOf, message, isSaving } = useForm<SavedLeaving>(
    'PUT',
    `/api/employees/${employee.id}/leaving-date`,
    (saved) => navigate(`/employees/${employee.id}`, { state: { notice: noticeOf(saved) } }),
  )

  return (
    <form {...formProps} className="mt-4 grid max-w-md gap-4">
      <TextField
        label="Last day at work"
        name="leavingDate"
        type="date"
        defaultValue={employee.leavingDate ?? ''}
        hint="Salary changes that start after this day are cancelled."
        problem={problemOf('leavingDate')}
      />
      <div>
        {message && <ErrorMessage message={message} />}
        <Button type="submit" disabled={isSaving}>
          Save
        </Button>
      </div>
    </form>
  )
}

function noticeOf({ cancelledSalaries }: SavedLeaving) {
  if (cancelledSalaries.length === 0) return 'The last day is saved.'

  const raises = cancelledSalaries.map(
    ({ amount, currency, effectiveDate }) => `${formatMoney(amount, currency)} from ${formatDate(effectiveDate)}`,
  )
  return `The last day is saved. Cancelled: ${raises.join(', ')}.`
}
