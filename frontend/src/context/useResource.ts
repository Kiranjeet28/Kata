import { useCallback, useRef, useState } from 'react'
import { normalizeApiError } from '../utils/errors'
import type { Resource } from './eventBookingState'

export function useResource<T>(initialData: T) {
  const [state, setState] = useState<Resource<T>>({ data: initialData, status: 'idle', error: null })
  const generation = useRef(0)

  const load = useCallback(async (request: () => Promise<T>) => {
    const attempt = ++generation.current
    setState((current) => ({ ...current, status: 'loading', error: null }))

    try {
      const data = await request()
      if (generation.current === attempt) setState({ data, status: 'ready', error: null })
    } catch (error) {
      if (generation.current === attempt) {
        setState((current) => ({ ...current, status: 'error', error: normalizeApiError(error) }))
      }
    }
  }, [])

  const update = useCallback((apply: (data: T) => T) => {
    generation.current++
    setState((current) => ({ data: apply(current.data), status: 'ready', error: null }))
  }, [])

  return { state, load, update }
}
