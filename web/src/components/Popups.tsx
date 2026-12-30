import { useEffect, useState } from 'react'
import Alert from './Alert'
import Button from './Button'

type Popup = { text: string; type?: 'error' | 'success' | 'info'; answer?: (yes: boolean) => void }
let show: (p: Popup) => void = () => {}

export const notify = (text: string, type: Popup['type'] = 'error') => show({ text, type })
export const ask = (text: string) => new Promise<boolean>((answer) => show({ text, answer }))

export default function Popups() {
  const [p, setP] = useState<Popup | null>(null)
  useEffect(() => { show = setP }, [])
  if (!p) return null
  const close = (yes: boolean) => { p.answer?.(yes); setP(null) }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-navy/50 p-6 min-w-0 [overflow-wrap:anywhere]">
      <div role="dialog" aria-modal="true" className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5">
        {p.answer ? <p className="font-bold">{p.text}</p> : <Alert title={p.text} type={p.type} />}
        <Button onClick={() => close(true)}>{p.answer ? 'Yes, continue' : 'OK'}</Button>
        {p.answer && <Button variant="secondary" onClick={() => close(false)}>Cancel</Button>}
      </div>
    </div>
  )
}