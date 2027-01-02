import { useEffect, useState } from 'react'

/** Loads something from the API, and loads it again when the address changes. */
export function useApi<T>(address: string) {
  const [data, setData] = useState<T>()

  useEffect(() => {
    // Without this, a slow answer to an old search could replace the answer to a newer one.
    const request = new AbortController()

    async function load() {
      const response = await fetch(address, { signal: request.signal })
      const answer = await response.json()
      if (!request.signal.aborted) setData(answer)
    }
    void load()

    return () => request.abort()
  }, [address])

  return data
}
