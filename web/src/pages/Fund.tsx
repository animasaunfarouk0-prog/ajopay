import { useState, type FormEvent } from 'react'
import Header from '../components/Header'
import Input from '../components/Input'
import Button from '../components/Button'
import { api } from '../lib/api'

export default function Fund() {
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function pay(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const kobo = Math.round(Number(amount) * 100)
      const data = await api<{ authorizationUrl: string }>('/payments/fund', { amount: kobo })
      window.location.assign(data.authorizationUrl)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-md bg-slate-50 font-sans">
      <header className="bg-navy p-5 text-white">
        <Header />
        <h1 className="mt-4 text-3xl font-bold">Fund wallet</h1>
      </header>
      <form onSubmit={pay} className="space-y-4 p-4">
        <Input label="Amount (₦)" type="number" min={100} max={500000} step="0.01" required
          value={amount} onChange={(e) => setAmount(e.target.value)} error={error} />
        <Button type="submit" disabled={busy}>{busy ? 'Processing…' : 'Pay with Paystack'}</Button>
      </form>
    </main>
  )
}