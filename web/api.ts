import type { Problem } from '../server/check-input.ts'

type Answer<T> = { ok: true; value: T } | { ok: false; message: string; problems: Problem[] }

/** Calls our API. A failure always comes back with a message for HR, also when the server can't be reached. */
export async function callApi<T>(address: string, options?: RequestInit): Promise<Answer<T>> {
  try {
    const response = await fetch(address, options)
    const body = await response.json()
    return response.ok ? { ok: true, value: body } : { ok: false, message: body.message, problems: body.problems ?? [] }
  } catch {
    // No answer, or something that is not from our API, such as the hosting page while the server starts.
    return { ok: false, message: 'The server can’t be reached. Check your connection and try again.', problems: [] }
  }
}
