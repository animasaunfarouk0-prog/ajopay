import { useEffect, useState } from 'react'
import { api, getSession } from './api' 

export type Line = {
  id: string
  amount: number
  status?: 'SUCCESS' | 'FAILED'
  journal: { type: string; description: string; createdAt: string; reference: string }
}

export const naira = (kobo: number) =>
  `₦${(Math.abs(kobo) / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`


const cache = new Map<string, unknown>()

export function useApi<T>(path: string) {
  const key = `${getSession()?.user.id}:${path}`
  const [tick, setTick] = useState(0)
  // <-- EDITED: Added loading?: boolean to the state type
  const [result, setResult] = useState<{ key: string; data?: T; error?: string; loading?: boolean }>({ key, loading: true })

  useEffect(() => {
    let active = true
    setResult((prev) => ({ key, data: prev.key === key ? prev.data : (cache.get(key) as T | undefined), loading: true })) // <-- ADDED
    api<T>(path)
      .then((data) => { cache.set(key, data); if (active) setResult({ key, data, loading: false }) }) // <-- EDITED
      .catch((e: Error) => active && setResult({ key, data: cache.get(key) as T, error: e.message, loading: false })) // <-- EDITED
    return () => { active = false }
  }, [path, key, tick])

  // <-- EDITED: Added loading: true to the fallback object
  const current = result.key === key ? result : { data: cache.get(key) as T | undefined, error: undefined, loading: true }
  return { data: current.data, error: current.error, loading: Boolean(current.loading), reload: () => setTick((t) => t + 1) }
}
