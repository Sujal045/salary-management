import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { countries } from '../shared/lists.ts'
import { formatMoney } from '../shared/money.ts'
import type { Problem } from '../server/check-input.ts'
import type { EmployeeDetails } from '../server/employee-service.ts'
import { callApi } from './api.ts'
import { Button } from './components/ui/button.tsx'
import { formatDate } from './format-date.ts'
import { TextField } from './FormField.tsx'
import { ErrorMessage, NotLoaded } from './Messages.tsx'
import { useApi } from './use-api.ts'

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
  const form = useRef<HTMLFormElement>(null)
  const [problems, setProblems] = useState<Problem[]>([])
  const [message, setMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    form.current!.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()
  }, [problems])

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)))

    setIsSaving(true)
    const headers = { 'Content-Type': 'application/json' }
    const answer = await callApi(`/api/employees/${employee.id}/salaries`, { method: 'POST', headers, body })
    setIsSaving(false)

    if (answer.ok) {
      await navigate(`/employees/${employee.id}`)
    } else {
      setProblems(answer.problems)
      setMessage(answer.message)
    }
  }

  const problemOf = (field: string) => problems.find((problem) => problem.field === field)?.message

  return (
    <form ref={form} noValidate onSubmit={save} className="mt-4 grid max-w-md gap-4">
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
        {message && <ErrorMessage message={message} />}
        <Button type="submit" disabled={isSaving}>
          Save
        </Button>
      </div>
    </form>
  )
}
