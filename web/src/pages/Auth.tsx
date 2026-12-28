import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import Button from '../components/Button'
import Input from '../components/Input'
import Card from '../components/Card'
import { api, saveSession, type Session } from '../lib/api'

export default function Auth({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register'
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const { confirm, ...values } = Object.fromEntries(new FormData(e.currentTarget))
    if (isRegister && values.password !== confirm) return setError('Passwords do not match')

    try {
      saveSession(await api<Session>(`/auth/${mode}`, values))
      navigate('/wallet')
    } catch (err) {
      setError((err as Error).message)
    }
     finally { setBusy(false) }

  }
  const tab = (active: boolean) =>
    `flex-1 rounded-xl py-3.5 text-center font-semibold ${active ? 'bg-navy text-white' : 'bg-stone-100'}`

  return (
    <main className="min-h-screen bg-slate-50 font-sans">
      <div className="bg-navy px-4 pb-20 pt-12 text-center">
        <Logo light />
      </div>

      <div className="mx-auto -mt-8 max-w-md px-4">
        <Card>
          <nav className="mb-6 flex gap-1">
            <Link to="/login" className={tab(!isRegister)}>Log in</Link>
            <Link to="/register" className={tab(isRegister)}>Register</Link>
          </nav>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && <Input label="Full name" name="name" placeholder="Your full name" required />}
            <Input label="Email address" name="email" type="email" placeholder="you@example.com" required />
            <Input label="Password" name="password" type="password" minLength={8} required />
            {!isRegister && (<Link to="/forgot-password" className="block text-right text-sm font-semibold text-navy">Forgot password?</Link>)}
            {isRegister && (
              <Input label="Confirm password" name="confirm" type="password" required />
            )}
            {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
            <Button type="submit" disabled={busy}> {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}</Button>
          </form>
        </Card>
        <p className="py-6 text-center text-sm text-slate-400">Test mode, demo only</p>
      </div>
    </main>
  )
}
