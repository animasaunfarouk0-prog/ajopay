import Button from './Button'

export default function Success({ title, amount, onClose }: { title: string; amount: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 !m-0 mx-auto flex max-w-md touch-none flex-col items-center justify-center gap-4 bg-white p-6 text-center">
      <div className="grid h-20 w-20 place-items-center rounded-full bg-green-100 text-4xl text-green-700">✓</div>
      <h2 className="text-2xl font-bold text-navy">{title}</h2>
      <p className="text-3xl font-bold">{amount}</p>
      <p className="text-slate-500">{new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>
      <div className="w-full"><Button onClick={onClose}>Done</Button></div>
    </div>
  )
}