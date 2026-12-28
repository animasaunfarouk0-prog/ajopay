import { Link } from 'react-router-dom'

const styles = {
  error: ['border-rose-200 bg-rose-50 text-rose-800', 'bg-rose-700', '!'],
  success: ['border-emerald-200 bg-emerald-50 text-emerald-800', 'bg-emerald-700', '✓'],
  info: ['border-amber-200 bg-amber-50 text-amber-800', 'bg-amber-600', 'i'],
}

type Props = { title: string; text?: string; upgrade?: boolean; type?: keyof typeof styles }

export default function Alert({ title, text, upgrade, type = 'error' }: Props) {
  const [box, dot, icon] = styles[type]
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-xl border p-4 text-left ${box}`}>
      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full font-bold text-white ${dot}`}>{icon}</span>
      <div>
        <p className="font-bold">{title}</p>
        {text && <p className="text-sm">{text}</p>}
        {upgrade && <Link to="/account" className="mt-2 inline-block font-bold text-navy underline">Upgrade KYC tier →</Link>}
      </div>
    </div>
  )
}