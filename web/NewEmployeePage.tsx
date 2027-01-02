import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import { countries, departments, jobTitles } from '../shared/lists.ts'
import type { Problem } from '../server/check-input.ts'
import { Button } from './components/ui/button.tsx'
import { ChoiceField, TextField } from './FormField.tsx'

export function NewEmployeePage() {
  const navigate = useNavigate()
  const form = useRef<HTMLFormElement>(null)
  const [country, setCountry] = useState('')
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
    const response = await fetch('/api/employees', { method: 'POST', headers, body })
    const answer = await response.json()
    setIsSaving(false)

    if (response.ok) await navigate(`/employees/${answer.id}`)
    else setProblems(answer.problems)
  }

  const problemOf = (field: string) => problems.find((problem) => problem.field === field)?.message
  const currency = countries[country]

  return (
    <>
      <h1 className="text-2xl font-semibold">Add employee</h1>
      {/* noValidate: the server checks everything and reports all mistakes at once. The browser would show one at a time. */}
      <form ref={form} noValidate onSubmit={save} className="mt-4 grid max-w-2xl gap-4 sm:grid-cols-2">
        <TextField label="Name" name="name" problem={problemOf('name')} />
        <TextField label="Email" name="email" type="email" problem={problemOf('email')} />
        <ChoiceField
          label="Country"
          name="country"
          choices={Object.keys(countries)}
          emptyChoice="Choose a country"
          value={country}
          onChange={(event) => setCountry(event.target.value)}
          problem={problemOf('country')}
        />
        <ChoiceField
          label="Department"
          name="department"
          choices={departments}
          emptyChoice="Choose a department"
          problem={problemOf('department')}
        />
        <ChoiceField
          label="Job title"
          name="jobTitle"
          choices={jobTitles}
          emptyChoice="Choose a job title"
          problem={problemOf('jobTitle')}
        />
        <TextField label="Joining date" name="joinedOn" type="date" problem={problemOf('joinedOn')} />
        <TextField
          label="Starting salary"
          name="amount"
          inputMode="decimal"
          hint={`Yearly, before tax${currency ? `, in ${currency}` : ''}`}
          problem={problemOf('amount')}
        />
        <div className="sm:col-span-2">
          <Button type="submit" disabled={isSaving}>
            Save
          </Button>
        </div>
      </form>
    </>
  )
}
