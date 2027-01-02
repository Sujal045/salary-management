import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router'
import { countries, departments, jobTitles } from '../shared/lists.ts'
import { Button } from './components/ui/button.tsx'
import { ChoiceField, TextField } from './FormField.tsx'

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
      <ChoiceField
        label={label}
        name={name}
        choices={choices}
        emptyChoice="All"
        value={searchParams.get(name) ?? ''}
        onChange={(event) => searchFor(event.currentTarget.form!)}
      />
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
      <TextField label="Name or email" name="search" type="search" ref={searchBox} maxLength={200} defaultValue={search} />
      {filter('Country', 'country', Object.keys(countries))}
      {filter('Department', 'department', departments)}
      {filter('Job title', 'jobTitle', jobTitles)}
      <Button type="submit">Search</Button>
    </form>
  )
}
