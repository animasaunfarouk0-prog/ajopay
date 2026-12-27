import Card from './Card'
import { naira, type Line } from '../lib/wallet'

export default function TxList({ lines }: { lines: Line[] }) {
  if (!lines.length) return <Card className="text-center text-slate-500">No transactions yet</Card>

  return (
    <Card className="divide-y">
      {lines.map((l) => (
        <div key={l.id} className="flex justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="font-semibold">{l.journal.description}</p>
            <p className="truncate text-sm text-slate-500">
              {new Date(l.journal.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · {l.journal.reference}
            </p>
          </div>
          <p className={`shrink-0 font-bold ${l.amount > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
            {l.amount > 0 ? '+' : '−'}{naira(l.amount)}
          </p>
        </div>
      ))}
    </Card>
  )
}