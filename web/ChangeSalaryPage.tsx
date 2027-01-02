import { useNavigate, useParams } from 'react-router'
import { countries } from '../shared/lists.ts'
import { formatMoney } from '../shared/money.ts'
import type { EmployeeDetails, SavedSalary } from '../server/employee-service.ts'
import { Button } from './components/ui/button.tsx'
import { formatDate } from './format-date.ts'
import { TextField } from './FormField.tsx'
import { ErrorMessage, NotLoaded, Question } from './Messages.tsx'
import { useApi } from './use-api.ts'
import { useForm } from './use-form.ts'

export function ChangeSalaryPage() {
  const { id } = useParams()
  const { data: employee, message } = useApi<EmployeeDetails>(`/api/employees/${id}`)
  if (!employee) return <NotLoaded message={message} />

  const current = employee.currentSalary
  return (
    <>
      <h1 className="text-2xl font-semibold">Change the salary of {employee.name}</h1>
      <p className="mt-2">
        {current
          ? `Current salary: ${formatMoney(current.amount, current.currency)}, from ${formatDate(current.effectiveDate)}`
          : 'No current salary yet.'}
      </p>
      <SalaryForm employee={employee} />
    </>
  )
}

function SalaryForm({ employee }: { employee: EmployeeDetails }) {
  const navigate = useNavigate()
  const { formProps, problemOf, message, isSaving } = useForm<SavedSalary>(
    'POST',
    `/api/employees/${employee.id}/salaries`,
    (saved) => navigate(`/employees/${employee.id}`, { state: { notice: noticeOf(saved) } }),
  )

  const question = problemOf('confirmed')

  return (
    <form {...formProps} className="mt-4 grid max-w-md gap-4">
      <TextField
        label="New salary"
        name="amount"
        inputMode="decimal"
        hint={`Yearly, before tax, in ${countries[employee.country]}`}
        problem={problemOf('amount')}
      />
      <TextField label="Starts on" name="effectiveDate" type="date" problem={problemOf('effectiveDate')} />
      <TextField label="Reason" name="reason" problem={problemOf('reason')} />
      <div>
        {question ? <Question text={question} /> : message && <ErrorMessage message={message} />}
        <Button type="submit" disabled={isSaving} {...(question && { name: 'confirmed', value: 'yes' })}>
          {question ? 'Save anyway' : 'Save'}
        </Button>
      </div>
    </form>
  )
}

function noticeOf({ nextSalary }: SavedSalary) {
  if (!nextSalary) return 'The salary is saved.'

  const { amount, currency, effectiveDate } = nextSalary
  return `The salary is saved. A later change still applies: ${formatMoney(amount, currency)} from ${formatDate(effectiveDate)}.`
}
