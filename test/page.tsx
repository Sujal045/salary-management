import { cleanup, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, vi } from 'vitest'
import { App } from '../web/App.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

/** Opens the app at an address. */
export function openPage(address: string) {
  render(
    <MemoryRouter initialEntries={[address]}>
      <App />
    </MemoryRouter>,
  )
}

/**
 * Answers the page's requests without a server. Each key is a request, such as "GET /api/employees". The types of the
 * answers come from the server, so a test can't use an answer that the real API would not give.
 */
export function fakeApi(answers: Record<string, () => Response | Promise<Response>>) {
  const fetch = vi.fn(async (address: string, options?: RequestInit) => {
    const request = `${options?.method ?? 'GET'} ${address}`
    if (!answers[request]) throw new Error(`The test has no answer for ${request}`)
    return answers[request]()
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}
