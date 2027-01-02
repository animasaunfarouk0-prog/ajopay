import { Link } from 'react-router-dom'
import { naira, useApi } from '../lib/wallet'

type Group = {
  id: string
  name: string
  contributionAmount: number
  isAdmin: boolean
  _count: { members: number }
  cycle: { paid: number; youPaid: boolean; dueDate: string } | null
}

export default function Reminders() {
  const { data } = useApi<Group[]>('/groups/mine')

  return data?.map((g) => {
    if (!g.cycle) return null
    const hours = (new Date(g.cycle.dueDate).getTime() - Date.now()) / 3_600_000
    const late = hours < 0
    const mine = !g.cycle.youPaid && hours <= 48
    // other members who are late, shown to the creator only
    const others = g.isAdmin && late ? g._count.members - g.cycle.paid - (g.cycle.youPaid ? 0 : 1) : 0
    if (!mine && others < 1) return null

    return (
      <Link key={g.id} to={`/groups/${g.id}`}
        className={`block rounded-xl p-4 font-semibold ${late ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'}`}>
        {mine && (
          <p>
            Your {naira(g.contributionAmount)} for {g.name} is{' '}
            {late ? 'overdue' : `due ${new Date(g.cycle.dueDate).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}`}. Tap to pay.
          </p>
        )}
        {others > 0 && <p>{others} other {others === 1 ? 'member is' : 'members are'} overdue in {g.name}.</p>}
      </Link>
    )
  })
}