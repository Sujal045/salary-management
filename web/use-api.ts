import { useEffect, useState } from 'react'
import { callApi } from './api.ts'

type Loaded<T> = { address?: string; data?: T; message?: string }

/** Loads something from the API. Loads it again when the address changes or on reload(). Until then, the old data stays. */
export function useApi<T>(address: string) {
  const [loaded, setLoaded] = useState<Loaded<T>>({})
  const [reloads, setReloads] = useState(0)

  useEffect(() => {
    // Without this, a slow answer to an old search could replace the answer to a newer one.
    const request = new AbortController()

    async function load() {
      const answer = await callApi<T>(address, { signal: request.signal })
      if (request.signal.aborted) return

      if (answer.ok) setLoaded({ address, data: answer.value })
      else setLoaded({ address, message: answer.problems.map((problem) => problem.message).join(' ') || answer.message })
    }
    void load()

    return () => request.abort()
  }, [address, reloads])

  return {
    data: loaded.data,
    message: loaded.message,
    isLoading: loaded.address !== address,
    reload: () => setReloads((count) => count + 1),
  }
}
