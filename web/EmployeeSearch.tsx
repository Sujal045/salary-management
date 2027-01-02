import { useEffect, useRef, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { countries, departments, jobTitles } from '../shared/lists.ts'
import { Button } from './components/ui/button.tsx'
import { Input } from './components/ui/input.tsx'
import { Label } from './components/ui/label.tsx'
import { NativeSelect, NativeSelectOption } from './components/ui/native-select.tsx'

/** Puts the search in the address. The list then loads what the address says. */
export function EmployeeSearch() {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''
  const searchBox = useRef<HTMLInputElement>(null)

  // Typing changes only the box. When the address changes, for example with the back button, the box follows it.
  useEffect(() => {
    searchBox.current!.value = search
  }, [search])

  /** The page number is not in the form, so every new search starts at the first page. */
  function searchFor(form: HTMLFormElement) {
    const params = new URLSearchParams()
    for (const [name, value] of new FormData(form)) if (value) params.set(name, String(value))
    setSearchParams(params)
  }

  function filter(label: string, name: string, choices: string[]) {
    return (
      <Field label={label} name={name}>
        <NativeSelect
          id={name}
          name={name}
          value={searchParams.get(name) ?? ''}
          onChange={(event) => searchFor(event.currentTarget.form!)}
        >
          <NativeSelectOption value="">All</NativeSelectOption>
          {choices.map((choice) => (
            <NativeSelectOption key={choice}>{choice}</NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
    )
  }

  return (
    <form
      role="search"
      className="my-4 flex flex-wrap items-end gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        searchFor(event.currentTarget)
      }}
    >
      <Field label="Name or email" name="search">
        <Input ref={searchBox} id="search" name="search" type="search" maxLength={200} defaultValue={search} />
      </Field>
      {filter('Country', 'country', Object.keys(countries))}
      {filter('Department', 'department', departments)}
      {filter('Job title', 'jobTitle', jobTitles)}
      <Button type="submit">Search</Button>
    </form>
  )
}

function Field({ label, name, children }: { label: string; name: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      {children}
    </div>
  )
}
