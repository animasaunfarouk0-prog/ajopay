import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Header from '../components/Header'
import Card from '../components/Card'
import Button from '../components/Button'
import Input from '../components/Input'
import { api, getSession } from '../lib/api'
import { naira, useApi } from '../lib/wallet'

type Group = { id: string; name: string; contributionAmount: number; frequencyDays: number; maxMembers: number; _count: { members: number } }
type Details = Omit<Group, '_count'> & {
  currentCycle: { id: string; number: number; status: string; dueDate: string; recipientId: string } | null
  status: string; adminId: string; minTrustScore: number
  members: { id: string; name: string; trustScore: number; hasPaid: boolean }[]
}

function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto min-h-screen max-w-md bg-slate-50 pb-6 font-sans">
      <header className="bg-navy p-5 text-white">
        <Header />
        <h1 className="mt-4 text-3xl font-bold">{title}</h1>
      </header>
      <div className="space-y-4 p-4">{children}</div>
    </main>
  )
}

export function GroupList() {
  const mine = useApi<Group[]>('/groups/mine')
  const open = useApi<Group[]>('/groups')
  const error = mine.error ?? open.error

  const list = (title: string, groups?: Group[]) => (
    <>
      <h2 className="text-xl font-bold text-navy">{title}</h2>
      {groups?.length === 0 && <p className="text-slate-500">No groups yet</p>}
      {groups?.map((g) => (
        <Link key={g.id} to={`/groups/${g.id}`} className="block">
          <Card>
            <h3 className="font-bold">{g.name}</h3>
            <p>{naira(g.contributionAmount)} every {g.frequencyDays} days</p>
            <p className="text-slate-500">{g._count.members} of {g.maxMembers} members</p>
          </Card>
        </Link>
      ))}
    </>
  )

  return (
    <Screen title="Groups">
      <Link to="/groups/new" className="block rounded-xl bg-navy py-3.5 text-center font-semibold text-white">Create group</Link>
      {error && <p role="alert" className="text-rose-700">{error}</p>}
      {list('My groups', mine.data)}
      {list('Open groups', open.data)}
    </Screen>
  )
}

export function CreateGroup() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    const f = new FormData(e.currentTarget)
    try {
      const group = await api<{ id: string }>('/groups', {
        name: f.get('name'),
        contributionAmount: Math.round(Number(f.get('amount')) * 100),
        frequencyDays: Number(f.get('days')),
        maxMembers: Number(f.get('max')),
        minTrustScore: Number(f.get('score')),
      })
      navigate(`/groups/${group.id}`)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <Screen title="Create group">
      <form onSubmit={submit} className="space-y-4">
        <Input label="Group name" name="name" minLength={3} maxLength={60} required />
        <Input label="Contribution per cycle (₦)" name="amount" type="number" min={100} defaultValue={20000} required />
        <Input label="Frequency (days)" name="days" type="number" min={1} max={30} defaultValue={30} required />
        <Input label="Maximum members" name="max" type="number" min={2} max={20} defaultValue={10} required />
        <Input label="Minimum trust score" name="score" type="number" min={0} max={100} defaultValue={50} required />
        {error && <p role="alert" className="text-rose-700">{error}</p>}
        <Button type="submit" disabled={busy}>Create group</Button>
      </form>
    </Screen>
  )
}

function Requests({ id, onDone }: { id: string; onDone: () => void }) {
  const [version, setVersion] = useState(0)
  const { data } = useApi<{ user: { id: string; name: string; trustScore: number } }[]>(`/groups/${id}/requests?v=${version}`)

  async function decide(userId: string, decision: string) {
    try {
      await api(`/groups/${id}/requests/${userId}/${decision}`, {})
      setVersion((v) => v + 1)
      onDone()
    } catch (err) {
      window.alert((err as Error).message)
    }
  }

  return data?.map(({ user }) => (
    <Card key={user.id} className="space-y-2">
      <p>{user.name} wants to join · Trust {user.trustScore}</p>
      <Button onClick={() => decide(user.id, 'approve')}>Approve</Button>
      <Button variant="secondary" onClick={() => decide(user.id, 'reject')}>Reject</Button>
    </Card>
  ))
}

export function GroupPage() {
  const { id } = useParams()
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { data, error: loadError } = useApi<Details>(`/groups/${id}?v=${version}`)
  const [last, setLast] = useState<Details>()
  if (data && data !== last) setLast(data)
  const g = data ?? (last?.id === id ? last : undefined) // keeps the page visible while reloading
  const userId = getSession()?.user.id

  async function act(path: string, question?: string) {
    if (question && !window.confirm(question)) return
    setError('')
    setBusy(true)
    try {
      await api(path, {})
      if (path.endsWith('/join')) window.alert('Request sent. Waiting for the creator to approve.') // <-- ADDED (Step 3)
      setVersion((v) => v + 1)
    } catch (err) {
      setError((err as Error).message)
    }
    setBusy(false)
  }

  if (!g) return <Screen title="Group"><p>{loadError ?? 'Loading…'}</p></Screen>

  const me = g.members.find((m) => m.id === userId)
  const isAdmin = g.adminId === userId
  const cycle = g.currentCycle
  const recipient = g.members.find((m) => m.id === cycle?.recipientId)
  const pot = naira(g.contributionAmount * g.members.length)

  return (
    <Screen title={g.name}>
      <p className="font-semibold">{g.status} · {naira(g.contributionAmount)} every {g.frequencyDays} days</p>
      <p>{g.members.length} of {g.maxMembers} members · Minimum trust score {g.minTrustScore}</p>

      {error && (
        <p role="alert" className="text-rose-700">
          {error} {error === 'Insufficient funds' && <Link to="/fund" className="font-bold underline">Fund wallet</Link>}
        </p>
      )}

      {g.status === 'OPEN' && !me && (
        <Button disabled={busy} onClick={() => act(`/groups/${id}/join`)}>Request to join</Button> // <-- EDITED (Step 3)
      )}
      {g.status === 'OPEN' && isAdmin && (
        <Button disabled={busy || g.members.length < 2}
          onClick={() => act(`/groups/${id}/start`, 'Start this group? No one else can join after this.')}>
          Start group
        </Button>
      )}

      {cycle && (
        <Card className="space-y-3">
          <p className="text-slate-500">Cycle {cycle.number} of {g.members.length}</p>
          <p className="font-bold">{recipient?.name} receives {pot}</p>
          <p>Due {new Date(cycle.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</p>

          {cycle.status === 'COLLECTING' && me && !me.hasPaid && (
            <Button disabled={busy}
              onClick={() => act(`/cycles/${cycle.id}/contribute`, `Pay ${naira(g.contributionAmount)} from your wallet?`)}>
              Pay my contribution
            </Button>
          )}
          {cycle.status === 'COLLECTING' && me?.hasPaid && <p className="text-emerald-700">You’ve paid this cycle.</p>}
          {cycle.status === 'READY_FOR_PAYOUT' && isAdmin && (
            <Button disabled={busy}
              onClick={() => act(`/cycles/${cycle.id}/payout`, `Pay out ${pot} to ${recipient?.name}? This can’t be undone.`)}>
              Pay out
            </Button>
          )}
          {cycle.status === 'READY_FOR_PAYOUT' && !isAdmin && <p>Everyone has paid. Waiting for the admin to pay out.</p>}
        </Card>
      )}

      {g.status === 'COMPLETED' && <Card>All cycles have been paid out.</Card>}

      {g.status === 'OPEN' && isAdmin && <Requests id={g.id} onDone={() => setVersion((v) => v + 1)} />} {/* <-- MOVED/ADDED (Step 2) */}

      <Card className="divide-y">
        {g.members.map((m, i) => (
          <div key={m.id} className="flex justify-between py-3">
            <p>{i + 1}. {m.name}{m.id === userId && ' (you)'}</p>
            <p className="text-slate-500">{cycle ? (m.hasPaid ? 'Paid' : 'Waiting') : `Trust ${m.trustScore}`}</p>
          </div>
        ))}
      </Card>
    </Screen>
  )
}
