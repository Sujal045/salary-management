import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import { countries, departments, jobTitles } from '../shared/lists.ts'
import type { Problem } from '../server/check-input.ts'
import type { EmployeeDetails } from '../server/employee-service.ts'
import { Button } from './components/ui/button.tsx'
import { ChoiceField, TextField } from './FormField.tsx'

/** Adds an employee, or changes the details of the given one. */
export function EmployeeForm({ employee }: { employee?: EmployeeDetails }) {
  const navigate = useNavigate()
  const form = useRef<HTMLFormElement>(null)
  const [country, setCountry] = useState(employee?.country ?? '')
  const [problems, setProblems] = useState<Problem[]>([])
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    form.current!.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()
  }, [problems])

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)))

    setIsSaving(true)
    const headers = { 'Content-Type': 'application/json' }
    const response = employee
      ? await fetch(`/api/employees/${employee.id}`, { method: 'PUT', headers, body })
      : await fetch('/api/employees', { method: 'POST', headers, body })
    const answer = await response.json()
    setIsSaving(false)

    if (response.ok) await navigate(`/employees/${answer.id}`)
    else setProblems(answer.problems)
  }

  const problemOf = (field: string) => problems.find((problem) => problem.field === field)?.message
  const currency = countries[country]

  return (
    // noValidate: the server checks everything and reports all mistakes at once. The browser would show one at a time.
    <form ref={form} noValidate onSubmit={save} className="mt-4 grid max-w-2xl gap-4 sm:grid-cols-2">
      <TextField label="Name" name="name" defaultValue={employee?.name} problem={problemOf('name')} />
      <TextField label="Email" name="email" type="email" defaultValue={employee?.email} problem={problemOf('email')} />
      {employee ? (
        <TextField
          label="Country"
          name="country"
          value={country}
          readOnly
          className="bg-muted"
          hint="The country can’t be changed."
          problem={problemOf('country')}
        />
      ) : (
        <ChoiceField
          label="Country"
          name="country"
          choices={Object.keys(countries)}
          emptyChoice="Choose a country"
          value={country}
          onChange={(event) => setCountry(event.target.value)}
          problem={problemOf('country')}
        />
      )}
      <ChoiceField
        label="Department"
        name="department"
        choices={departments}
        emptyChoice="Choose a department"
        defaultValue={employee?.department}
        problem={problemOf('department')}
      />
      <ChoiceField
        label="Job title"
        name="jobTitle"
        choices={jobTitles}
        emptyChoice="Choose a job title"
        defaultValue={employee?.jobTitle}
        problem={problemOf('jobTitle')}
      />
      <TextField
        label="Joining date"
        name="joinedOn"
        type="date"
        defaultValue={employee?.joinedOn}
        problem={problemOf('joinedOn')}
      />
      {!employee && (
        <TextField
          label="Starting salary"
          name="amount"
          inputMode="decimal"
          hint={`Yearly, before tax${currency ? `, in ${currency}` : ''}`}
          problem={problemOf('amount')}
        />
      )}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={isSaving}>
          Save
        </Button>
      </div>
    </form>
  )
}
