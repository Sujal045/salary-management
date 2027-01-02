import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import type { Problem } from '../server/check-input.ts'
import { callApi } from './api.ts'

/** Sends a form to the API. When the answer lists mistakes, it gives them by field and moves to the first one. */
export function useForm<T>(
  method: 'POST' | 'PUT' | 'DELETE',
  address: string,
  onSaved: (value: T) => void | Promise<void>,
) {
  const ref = useRef<HTMLFormElement>(null)
  const [problems, setProblems] = useState<Problem[]>([])
  const [message, setMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    ref.current!.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()
  }, [problems])

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)))

    setIsSaving(true)
    const answer = await callApi<T>(address, { method, headers: { 'Content-Type': 'application/json' }, body })
    setIsSaving(false)

    if (answer.ok) {
      await onSaved(answer.value)
    } else {
      setProblems(answer.problems)
      setMessage(answer.message)
    }
  }

  return {
    // noValidate: the server checks everything and reports all mistakes at once. The browser would show one at a time.
    formProps: { ref, onSubmit, noValidate: true },
    problemOf: (field: string) => problems.find((problem) => problem.field === field)?.message,
    message,
    isSaving,
  }
}
