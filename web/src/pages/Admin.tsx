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
  const [version, setVersion] = useState(0)
  const flags = useApi<Flag[]>(`/admin/flags?status=OPEN&v=${version}`)
  const wallets = useApi<Wallet[]>('/admin/wallets')

  async function review(id: string, status: string) {
    try {
      await api(`/admin/flags/${id}`, { status }, 'PATCH')
      setVersion((v) => v + 1)
    } catch (err) {
      window.alert((err as Error).message)
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-md bg-slate-50 font-sans">
      <header className="bg-navy p-5 text-white">
        <Header />
        <h1 className="mt-4 text-3xl font-bold">Admin</h1>
      </header>
      <div className="space-y-3 p-4">
        {(flags.error ?? wallets.error) && <p className="text-rose-700">{flags.error ?? wallets.error}</p>}
        <h2 className="font-bold">Open flags</h2>
        {flags.data?.length === 0 && <p>No open flags</p>}
        {flags.data?.map((f) => (
          <Card key={f.id} className="space-y-2">
            {/* <-- EDITED: Replaced single name/email line with full rule, user, date, and JSON details */}
            <p className="font-bold">{rules[f.rule] ?? f.rule}</p>
            <p>{f.user.name} · {f.user.email}</p>
            <p className="text-sm text-slate-500">{new Date(f.createdAt).toLocaleString('en-GB')}</p>
            <p>{describe(f)}</p>
            <Button onClick={() => review(f.id, 'REVIEWED')}>Mark reviewed</Button>
            <Button variant="secondary" onClick={() => review(f.id, 'DISMISSED')}>Dismiss</Button>
          </Card>
        ))}
        <h2 className="font-bold">Wallet checks</h2>
        {wallets.data?.map((w) => <Check key={w.id} wallet={w} />)}
      </div>
    </main>
  )
}
 