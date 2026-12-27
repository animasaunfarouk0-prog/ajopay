const BASE = import.meta.env.VITE_API_URL

export type Session = {
  user: { id: string; email: string; name: string; role: string }
  accessToken: string
  refreshToken: string
}

export function getSession(): Session | null {
  try {
    return JSON.parse(localStorage.getItem('session') ?? 'null')
  } catch {
    localStorage.removeItem('session')
    return null
  }
}
export const saveSession = (s: Session) => localStorage.setItem('session', JSON.stringify(s))
export const clearSession = () => localStorage.removeItem('session')

// <-- EDITED: Added method parameter defaulting to POST/GET
function send(path: string, body?: unknown, token?: string, method = body ? 'POST' : 'GET') {
  const headers: Record<string, string> = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  return fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined }) // <-- EDITED: Uses method
}

// <-- EDITED: Added optional method parameter
export async function api<T>(path: string, body?: unknown, method?: string): Promise<T> {
  const session = getSession()
  let res = await send(path, body, session?.accessToken, method) // <-- EDITED: Passed method

  if (res.status === 401 && session && path !== '/auth/login') {
    const r = await send('/auth/refresh', { refreshToken: session.refreshToken })
    if (r.ok) {
      const fresh: Session = (await r.json()).data
      saveSession(fresh)
      res = await send(path, body, fresh.accessToken, method) // <-- EDITED: Passed method on retry
    } else if (r.status === 401) {
      clearSession()
      window.location.assign('/login')
    }
  }

  const json = await res.json().catch(() => null)
  if (!res.ok || !json?.success) {
    const details = json?.details ? ` ${JSON.stringify(json.details)}` : ''
    throw new Error((json?.message ?? 'Something went wrong') + details)
  }
  return json.data as T
}
