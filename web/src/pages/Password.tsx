import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Button from '../components/Button'
import Input from '../components/Input'
import Card from '../components/Card'
import { api } from '../lib/api'

export default function Password({ mode }: { mode: 'forgot' | 'reset' }) {
  const [params] = useSearchParams()
  const [message, setMessage] = useState('')

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.currentTarget))
    const body = mode === 'reset' ? { ...values, token: params.get('token') } : values
    try {
      const data = await api<{ message: string }>(`/auth/${mode}-password`, body)
      setMessage(data.message)
    } catch (err) {
      setMessage((err as Error).message)
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-md bg-slate-50 p-4 pt-16 font-sans">
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <h1 className="text-2xl font-bold text-navy">
            {mode === 'forgot' ? 'Forgot password' : 'Set a new password'}
          </h1>
          {mode === 'forgot'
            ? <Input label="Email address" name="email" type="email" required />
            : <Input label="New password" name="password" type="password" minLength={8} required />}
          {message && <p role="status" className="text-sm">{message}</p>}
          <Button type="submit">{mode === 'forgot' ? 'Send reset link' : 'Reset password'}</Button>
          <Link to="/login" className="block text-center font-semibold text-navy">Back to log in</Link>
        </form>
      </Card>
    </main>
  )
}