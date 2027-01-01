import { Link } from 'react-router-dom'
import { naira, useApi } from '../lib/wallet'

type Group = {
  id: string
  name: string
  contributionAmount: number
  cycle: { youPaid: boolean; dueDate: string } | null
}

export default function Reminders() {
  const { data } = useApi<Group[]>('/groups/mine')

  return data?.map((g) => {
    if (!g.cycle || g.cycle.youPaid) return null
    const hours = (new Date(g.cycle.dueDate).getTime() - Date.now()) / 3_600_000
    if (hours > 48) return null
    const late = hours < 0

    return (
      <Link key={g.id} to={`/groups/${g.id}`}
        className={`block rounded-xl p-4 font-semibold ${late ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'}`}>
        Your {naira(g.contributionAmount)} for {g.name} is{' '}
        {late ? 'overdue' : `due ${new Date(g.cycle.dueDate).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}`}. Tap to pay.
      </Link>
    )
  })
}