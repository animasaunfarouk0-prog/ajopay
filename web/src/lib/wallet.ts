import { useEffect, useState } from 'react'
import { api } from './api'

export type Line = {
  id: string
  amount: number
  journal: { type: string; description: string; createdAt: string; reference: string }
}

export const naira = (kobo: number) =>
  `₦${(Math.abs(kobo) / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`

export function useApi<T>(path: string) {
  const [result, setResult] = useState<{ path: string; data?: T; error?: string }>({ path })

  useEffect(() => {
    let active = true
    api<T>(path)
      .then((data) => active && setResult({ path, data }))
      .catch((e: Error) => active && setResult({ path, error: e.message }))
    return () => { active = false }
  }, [path])

  return result.path === path ? result : { path, data: undefined, error: undefined }
}