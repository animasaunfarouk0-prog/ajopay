import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' }

export default function Button({ variant = 'primary', className = '', ...props }: Props) {
  const style = variant === 'primary' ? 'bg-navy text-white' : 'bg-stone-100 text-stone-900'
  return (
    <button
      className={`w-full rounded-xl px-4 py-3.5 font-semibold disabled:bg-slate-200 disabled:text-slate-500 ${style} ${className}`}
      {...props}
    />
  )
}