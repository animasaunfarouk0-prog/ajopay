import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'

export default function Payment() {
  const [params] = useSearchParams()
  const reference = params.get('reference')
  const [status, setStatus] = useState('PENDING')
  const [checks, setChecks] = useState(0)

  useEffect(() => {
    if (status !== 'PENDING' || checks >= 6) return
    const timer = setTimeout(async () => {
      try {
        const p = await api<{ status: string }>(`/payments/${reference}`)
        setStatus(p.status)
      } catch { /* try again on the next check */ }
      setChecks((c) => c + 1)
    }, 5000)
    return () => clearTimeout(timer)
  }, [reference, status, checks])

  const title = status === 'SUCCESS' ? 'Wallet credited'
    : status === 'FAILED' ? 'Payment didn’t go through'
    : checks >= 6 ? 'Payment is still pending' : 'Confirming your payment…'

  return (
    <main className="mx-auto max-w-md space-y-4 p-6 pt-24 text-center font-sans">
      <h1 className="text-2xl font-bold text-navy">{title}</h1>
      <p className="text-slate-500">{reference}</p>
      <Link to="/wallet" className="block rounded-xl bg-navy py-3.5 font-semibold text-white">Back to wallet</Link>
    </main>
  )
}