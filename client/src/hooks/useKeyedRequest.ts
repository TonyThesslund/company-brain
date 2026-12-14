import { useEffect, useState } from 'react'

interface Settled<T> {
  key: string
  data: T | null
  error: string | null
}

export interface RequestState<T> {
  data: T | null
  error: string | null
  loading: boolean
}

interface Options {
  /** Wait this long after the key last changed before sending the request (debounce). */
  delayMs?: number
  /** Message shown when the request fails with something that is not an Error. */
  fallbackError?: string
}

/**
 * Runs `load(key)` whenever `key` changes and returns the latest result.
 *
 * `loading` is derived (the last settled result belongs to a different key) rather than
 * set inside the effect, so the effect only calls setState from async callbacks.
 * Pass `null` or `undefined` as the key to skip the request.
 *
 * `load` must be stable between renders: a module-level function, not an inline arrow.
 */
export function useKeyedRequest<T>(
  key: string | null | undefined,
  load: (key: string) => Promise<T>,
  { delayMs = 0, fallbackError = 'Request failed' }: Options = {},
): RequestState<T> {
  const [settled, setSettled] = useState<Settled<T> | null>(null)

  useEffect(() => {
    if (key == null) return

    let cancelled = false
    const timer = setTimeout(() => {
      load(key)
        .then((data) => {
          if (!cancelled) setSettled({ key, data, error: null })
        })
        .catch((cause: unknown) => {
          if (cancelled) return
          setSettled({
            key,
            data: null,
            error: cause instanceof Error ? cause.message : fallbackError,
          })
        })
    }, delayMs)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [key, load, delayMs, fallbackError])

  if (key == null) return { data: null, error: null, loading: false }

  return {
    data: settled?.data ?? null,
    error: settled?.error ?? null,
    loading: settled?.key !== key,
  }
}
