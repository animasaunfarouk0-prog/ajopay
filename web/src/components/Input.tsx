import { useState, type InputHTMLAttributes } from 'react'

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }

export default function Input({ label, error, type, ...props }: Props) {
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'
  const [invalid, setInvalid] = useState('')

  return (
    <div className="text-left text-sm font-semibold text-slate-700">
      <label className="block">
        {label}
        <div className="relative mt-2">
          <input
            type={isPassword && show ? 'text' : type}
            className={`w-full rounded-xl bg-stone-100 p-4 text-base font-normal ${isPassword ? 'pr-16' : ''}`}
            {...props}
            onInvalid={(e) => {
              e.preventDefault()
              setInvalid(e.currentTarget.validationMessage)
            }}
            onChange={(e) => {
              setInvalid('')
              props.onChange?.(e)
            }}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShow(!show)}
              className="absolute inset-y-0 right-4 font-semibold text-navy"
            >
              {show ? 'Hide' : 'Show'}
            </button>
          )}
        </div>
      </label>
      {(invalid || error) && (
        <span role="alert" className="mt-2 block rounded-lg bg-rose-50 p-2 text-rose-700">
          ⚠ {invalid || error}
        </span>
      )}
    </div>
  )
}
