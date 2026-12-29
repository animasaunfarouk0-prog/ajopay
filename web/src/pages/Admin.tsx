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

type Wallet = {
  id: string
  type: 'USER' | 'GROUP' | 'SYSTEM'
  name: string
  email: string | null
  stored: number
  ledger: number
}

const sections = [
  { type: 'USER', title: 'User wallets' },
  { type: 'GROUP', title: 'Group wallets' },
  { type: 'SYSTEM', title: 'System wallets' },
] as const

const money = (k: number) => (k < 0 ? '−' : '') + naira(Math.abs(k))
const matches = (w: Wallet) => w.stored === w.ledger

function Wallets({ wallets }: { wallets: Wallet[] }) {
  const total = wallets.reduce((sum, w) => sum + w.stored, 0)
  const bad = wallets.filter((w) => !matches(w)).length
  const balanced = total === 0 && bad === 0

  return (
    <>
      <Card>
        <p className={`font-bold ${balanced ? 'text-emerald-700' : 'text-rose-700'}`}>
          {balanced ? '✓ Books balanced' : '⚠ Books need checking'}
        </p>
        <p className="text-sm text-slate-500">
          All wallets add up to {money(total)} · {bad} mismatch{bad === 1 ? '' : 'es'}
        </p>
      </Card>

      {sections.map(({ type, title }) => {
        // mismatches first
        const list = wallets
          .filter((w) => w.type === type)
          .sort((a, b) => Number(matches(a)) - Number(matches(b)))

        return (
          <section key={type} className="space-y-2">
            <div className="flex justify-between pt-3 font-bold text-navy">
              <h2>{title} ({list.length})</h2>
              <span>{money(list.reduce((sum, w) => sum + w.stored, 0))}</span>
            </div>
            {list.length === 0 && <p className="text-slate-500">None yet</p>}
            {list.map((w) => (
              <Card key={w.id}>
                <div className="flex justify-between gap-3">
                  <p className="font-bold">{w.name}</p>
                  <p className="font-bold">{money(w.stored)}</p>
                </div>
                {w.email && <p className="text-sm text-slate-500">{w.email}</p>}
                <p className={`text-sm ${matches(w) ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {matches(w) ? '✓ Matches ledger' : `Mismatch: ledger says ${money(w.ledger)}`}
                </p>
              </Card>
            ))}
          </section>
        )
      })}
    </>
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
    <main className="mx-auto min-h-screen max-w-md bg-slate-50 pb-6 font-sans">
      <header className="bg-navy p-5 text-white">
        <Header />
        <h1 className="mt-4 text-3xl font-bold">Admin</h1>
      </header>
      <div className="space-y-3 p-4">
        <div className="flex gap-2">
          {['Flags', 'Wallets'].map((t) => (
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

        {tab === 'Wallets' && (wallets.data ? <Wallets wallets={wallets.data} /> : <p>Loading…</p>)}
      </div>
    </main>
  )
}
