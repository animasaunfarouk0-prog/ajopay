import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import Header from '../components/Header'
import Card from '../components/Card'
import Button from '../components/Button'
import Input from '../components/Input'
import Alert from '../components/Alert'
import PinPrompt from '../components/PinPrompt'
import { notify } from '../components/Popups'
import { api, getSession } from '../lib/api'
import { naira, useApi } from '../lib/wallet'
import Skeleton from '../components/Skeleton'
import Success from '../components/Success'

type Group = { id: string; name: string; contributionAmount: number; frequencyDays: number; maxMembers: number; _count: { members: number } }
type MyGroup = Group & {
  status: string
  cycle: { paid: number; recipientName: string; dueDate: string; youPaid: boolean } | null
}
type Details = Omit<Group, '_count'> & {
  currentCycle: { id: string; number: number; status: string; dueDate: string; recipientId: string } | null
  status: string; adminId: string; minTrustScore: number; joinCode: string | null
  memberCount?: number
  members: { id: string; name: string; trustScore: number; hasPaid: boolean }[]
}

const shortDate = (date: string) => new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

const dueLabel = (date: string) => {
  const hours = (new Date(date).getTime() - Date.now()) / 3_600_000
  return hours < 0 ? 'Overdue' : hours <= 24 ? 'Due within 24 hours' : null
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

function JoinByCode() {
  const navigate = useNavigate()
  const [msg, setMsg] = useState('')

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    try {
      const { id } = await api<{ id: string }>('/groups/join-by-code', { code: new FormData(e.currentTarget).get('code') })
      navigate(`/groups/${id}`)
    } catch (err) {
      setMsg((err as Error).message)
    }
  }

  return (
    <form onSubmit={send} className="space-y-2">
      <Input label="Have a group code?" name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required error={msg} />
      <Button type="submit">Send request</Button>
    </form>
  )
}

function GroupCard({ group: g }: { group: MyGroup }) {
  return (
    <Card className="space-y-2">
      <div className="flex justify-between gap-3">
        <h3 className="font-bold">{g.name}</h3>
        {g.cycle && (
          <span className={`text-sm font-semibold ${g.cycle.youPaid ? 'text-green-700' : 'text-amber-700'}`}>
            {g.cycle.youPaid ? 'You paid' : 'You haven’t paid'}
          </span>
        )}
      </div>
      <p>{naira(g.contributionAmount)} every {g.frequencyDays} days</p>
      {g.cycle ? (
        <>
          <div className="h-2 rounded-full bg-slate-200">
            <div className="h-2 rounded-full bg-navy" style={{ width: `${(g.cycle.paid / g._count.members) * 100}%` }} />
          </div>
          <p className="text-sm">{g.cycle.paid} of {g._count.members} paid</p>
          <p className="text-sm text-slate-500">{g.cycle.recipientName} collects, due {shortDate(g.cycle.dueDate)}</p>
          {!g.cycle.youPaid && dueLabel(g.cycle.dueDate) && (
            <p className="text-sm font-bold text-rose-700">{dueLabel(g.cycle.dueDate)}</p>
          )}
        </>
      ) : (
        <p className="text-slate-500">
          {g.status === 'COMPLETED' ? 'Completed' : `${g._count.members} of ${g.maxMembers} members, not started`}
        </p>
      )}
    </Card>
  )
}

export function GroupList() {
  const { data, error } = useApi<MyGroup[]>('/groups/mine')

  return (
    <Screen title="Groups">
      <Link to="/groups/new" className="block rounded-xl bg-navy py-3.5 text-center font-semibold text-white">Create group</Link>
      {error && <Alert title={error} />}
      <JoinByCode />
      <h2 className="text-xl font-bold text-navy">My groups</h2>
      {!data && !error && <Skeleton />}
      {data?.length === 0 && <p className="text-slate-500">No groups yet</p>}
      {data?.map((g) => (
        <Link key={g.id} to={`/groups/${g.id}`} className="block">
          <GroupCard group={g} />
        </Link>
      ))}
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
        {error && <Alert title={error} />}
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
      notify((err as Error).message)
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
  const [pinRequest, setPinRequest] = useState<{ path: string; title: string; subtitle: string } | null>(null)
  const [success, setSuccess] = useState<{ title: string; amount: string } | null>(null)
  const { data, error: loadError } = useApi<Details>(`/groups/${id}?v=${version}`)
  const mine = useApi<{ status: string } | null>(`/groups/${id}/my-request?v=${version}`)
  const [last, setLast] = useState<Details>()
  if (data && data !== last) setLast(data)
  const g = data ?? (last?.id === id ? last : undefined)
  const userId = getSession()?.user.id

  async function act(path: string, question?: string, body: object = {}) {
    if (question && !window.confirm(question)) return
    setError('')
    setBusy(true)
    try {
      await api(path, body)
      if (path.endsWith('/contribute')) setSuccess({ title: 'Contribution paid', amount: naira(g!.contributionAmount) })
      if (path.endsWith('/payout')) setSuccess({ title: 'Payout sent', amount: naira(g!.contributionAmount * g!.members.length) })
      setVersion((v) => v + 1)
    } catch (err) {
      setError((err as Error).message)
    }
    setBusy(false)
  }

  if (!g) return <Screen title="Group">{loadError ? <Alert title={loadError} /> : <Skeleton count={2} />}</Screen>

  const me = g.members.find((m) => m.id === userId)
  const isAdmin = g.adminId === userId
  const cycle = g.currentCycle
  const recipient = g.members.find((m) => m.id === cycle?.recipientId)
  const pot = naira(g.contributionAmount * g.members.length)

  function moveUp(i: number) {
    const userIds = g!.members.map((m) => m.id)
    ;[userIds[i - 1], userIds[i]] = [userIds[i], userIds[i - 1]]
    act(`/groups/${id}/order`, undefined, { userIds })
  }

  return (
    <Screen title={g.name}>
      {success && <Success {...success} onClose={() => setSuccess(null)} />}
      {pinRequest && (
        <PinPrompt
          fingerprint
          title={pinRequest.title}
          subtitle={pinRequest.subtitle}
          onCancel={() => setPinRequest(null)}
          onConfirm={(pin) => {
            const target = pinRequest.path
            setPinRequest(null)
            act(target, undefined, { pin })
          }}
        />
      )}

      <p className="font-semibold">{g.status} · {naira(g.contributionAmount)} every {g.frequencyDays} days</p>
      <p>{g.memberCount ?? g.members.length} of {g.maxMembers} members · Minimum trust score {g.minTrustScore}</p>

      {g.joinCode && g.status === 'OPEN' && <Card>Invite code: <b className="text-2xl">{g.joinCode}</b></Card>}

      {error && <Alert title={error} />}
      {error === 'Insufficient funds' && <Link to="/fund" className="block font-bold text-navy underline">Fund wallet</Link>}

      {g.status === 'OPEN' && !me && (mine.data?.status === 'PENDING'
        ? <Alert type="info" title="Request sent" text="Waiting for approval." />
        : <>
            {mine.data?.status === 'REJECTED' && <Alert title="Your request was rejected" />}
            <Button disabled={busy} onClick={() => act(`/groups/${id}/join`)}>Request to join</Button>
          </>)}

      {g.status === 'OPEN' && isAdmin && (
        <>
          <Button disabled={busy || g.members.length < 2}
            onClick={() => act(`/groups/${id}/start`, 'Start this group? No one else can join after this.')}>
            Start group
          </Button>
          {g.members.length < 2 && <p className="text-sm text-slate-500">You need at least 2 members to start.</p>}
        </>
      )}

      {cycle && (
        <Card className="space-y-3">
          <p className="text-slate-500">Cycle {cycle.number} of {g.members.length}</p>
          <p className="font-bold">{recipient?.name} receives {pot}</p>
          <p>Due {shortDate(cycle.dueDate)}</p>

          {cycle.status === 'COLLECTING' && me && !me.hasPaid && (
            <Button
              disabled={busy}
              onClick={() =>
                setPinRequest({
                  path: `/cycles/${cycle.id}/contribute`,
                  title: `Pay ${naira(g.contributionAmount)}`,
                  subtitle: `Enter your 4-digit PIN to pay Cycle ${cycle.number}`,
                })
              }
            >
              Pay my contribution
            </Button>
          )}
          {cycle.status === 'COLLECTING' && me?.hasPaid && <Alert type="success" title="You’ve paid this cycle." />}
          {cycle.status === 'READY_FOR_PAYOUT' && isAdmin && (
            <Button
              disabled={busy}
              onClick={() =>
                setPinRequest({
                  path: `/cycles/${cycle.id}/payout`,
                  title: `Pay out ${pot}`,
                  subtitle: `Enter your 4-digit PIN to release funds to ${recipient?.name}`,
                })
              }
            >
              Pay out
            </Button>
          )}
          {cycle.status === 'READY_FOR_PAYOUT' && !isAdmin && <p>Everyone has paid. Waiting for the creator to pay out.</p>}
        </Card>
      )}

      {g.status === 'COMPLETED' && <Alert type="success" title="All cycles have been paid out." />}

      {g.status === 'OPEN' && isAdmin && <Requests id={g.id} onDone={() => setVersion((v) => v + 1)} />}

      <Card className="divide-y">
        {g.members.map((m, i) => (
          <div key={m.id} className="flex justify-between gap-3 py-3">
            <p>{i + 1}. {m.name}{m.id === userId && ' (you)'}</p>
            <p className={cycle && !m.hasPaid && dueLabel(cycle.dueDate) === 'Overdue' ? 'font-bold text-rose-700' : 'text-slate-500'}>
              {cycle ? (m.hasPaid ? 'Paid' : dueLabel(cycle.dueDate) === 'Overdue' ? 'Overdue' : 'Waiting') : `Trust ${m.trustScore}`}
            </p>
            {g.status === 'OPEN' && isAdmin && i > 0 && (
              <button onClick={() => moveUp(i)} disabled={busy} className="font-bold text-navy" aria-label={`Move ${m.name} up`}>↑</button>
            )}
          </div>
        ))}
      </Card>
    </Screen>
  )
}
