import { useState } from 'react'
import { useNavigate } from 'react-router'
import { countries, departments, jobTitles } from '../shared/lists.ts'
import type { EmployeeDetails } from '../server/employee-service.ts'
import { Button } from './components/ui/button.tsx'
import { ChoiceField, TextField } from './FormField.tsx'
import { ErrorMessage } from './Messages.tsx'
import { useForm } from './use-form.ts'

/** Adds an employee, or changes the details of the given one. */
export function EmployeeForm({ employee }: { employee?: EmployeeDetails }) {
  const navigate = useNavigate()
  const [country, setCountry] = useState(employee?.country ?? '')
  const { formProps, problemOf, message, isSaving } = useForm<{ id: number }>(
    employee ? 'PUT' : 'POST',
    employee ? `/api/employees/${employee.id}` : '/api/employees',
    ({ id }) => navigate(`/employees/${id}`, { replace: true }),
  )
  const currency = countries[country]

  return (
    <form {...formProps} className="mt-4 grid max-w-2xl gap-4 sm:grid-cols-2">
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
        {message && <ErrorMessage message={message} />}
        <Button type="submit" disabled={isSaving}>
          Save
        </Button>
      </div>
    </form>
  )
}
