import { useState } from 'react'
import Header from '../components/Header'
import Card from '../components/Card'
import Button from '../components/Button'
import { api } from '../lib/api'
import { naira, useApi } from '../lib/wallet'

type Flag = { id: string; rule: string; details: Record<string, unknown>; createdAt: string; user: { name: string; email: string } }

const rules: Record<string, string> = {
  VELOCITY: 'Too many transactions in a short time',
  TIER_LIMIT: 'Over the KYC tier limit',
  LARGE_AMOUNT: 'Large amount',
}
function describe({ rule, details }: Flag) {
  if (rule === 'VELOCITY') {
    return `${details.recentOutgoing} outgoing transactions in ${details.windowSeconds} seconds.`
  }
  const amount = naira(Number(details.amount))
  const limit = naira(Number(details.limit))
  if (rule === 'TIER_LIMIT') return `Blocked: tried ${amount}, limit is ${limit}.`
  if (rule === 'LARGE_AMOUNT') return `${amount}, at least 80% of the ${limit} limit.`
  return JSON.stringify(details)
}
type Wallet = { id: string; type: string; user: { name: string } | null; group: { name: string } | null }

function Check({ wallet }: { wallet: Wallet }) {
  const { data } = useApi<{ stored: number; ledger: number; matches: boolean }>(`/admin/wallets/${wallet.id}/reconcile`)
  const money = (k: number) => (k < 0 ? '−' : '') + naira(k)
  return (
    <Card>
      <p className="font-bold">{wallet.user?.name ?? wallet.group?.name ?? wallet.type}</p>
      {data && <p className={data.matches ? 'text-emerald-700' : 'text-rose-700'}>
        Stored {money(data.stored)} · Ledger {money(data.ledger)} · {data.matches ? 'Match' : 'Mismatch'}
      </p>}
    </Card>
  )
}

export default function Admin() {
  const [tab, setTab] = useState('Flags')
  const [status, setStatus] = useState('OPEN')
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const flags = useApi<Flag[]>(`/admin/flags?status=${status}&v=${version}`) 
  const wallets = useApi<Wallet[]>('/admin/wallets')

  async function review(id: string, nextStatus: string) {
    setError('')
    setBusy(true)
    try {
      await api(`/admin/flags/${id}`, { status: nextStatus }, 'PATCH')
      setVersion((v) => v + 1)
    } catch (err) {
      setError((err as Error).message)
    }
    setBusy(false)
  }

  const errMsg = error || flags.error || wallets.error

  return (
    <main className="mx-auto min-h-screen max-w-md bg-slate-50 font-sans">
      <header className="bg-navy p-5 text-white">
        <Header />
        <h1 className="mt-4 text-3xl font-bold">Admin</h1>
      </header>
      <div className="space-y-3 p-4">
        <div className="flex gap-2">
          {['Flags', 'Wallets'].map((t) => ( // <-- EDITED: removed 'Admins'
            <Button key={t} variant={tab === t ? 'primary' : 'secondary'} onClick={() => setTab(t)}>{t}</Button>
          ))}
        </div>

        {errMsg && <p role="alert" className="text-rose-700">{errMsg}</p>}

        {tab === 'Flags' && (
          <>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded-xl bg-white p-3">
              <option>OPEN</option>
              <option>REVIEWED</option>
              <option>DISMISSED</option>
            </select>

            <h2 className="font-bold">{status[0] + status.slice(1).toLowerCase()} flags</h2>
            {flags.data?.length === 0 && <p>No {status.toLowerCase()} flags</p>} 
            {flags.data?.map((f) => (
              <Card key={f.id} className="space-y-2">
                <p className="font-bold">{rules[f.rule] ?? f.rule}</p>
                <p>{f.user.name} · {f.user.email}</p>
                <p className="text-sm text-slate-500">{new Date(f.createdAt).toLocaleString('en-GB')}</p>
                <p>{describe(f)}</p>
                {status === 'OPEN' && (
                  <>
                    <Button disabled={busy} onClick={() => review(f.id, 'REVIEWED')}>Mark reviewed</Button>
                    <Button disabled={busy} variant="secondary" onClick={() => review(f.id, 'DISMISSED')}>Dismiss</Button>
                  </>
                )}
              </Card>
            ))}
          </>
        )}

        {tab === 'Wallets' && (
          <>
            <h2 className="font-bold">Wallet checks</h2>
            {wallets.data?.map((w) => <Check key={w.id} wallet={w} />)}
          </>
        )}
      </div>
    </main>
  )
}
