import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { clearSession, getSession } from '../lib/api'
import Logo from './Logo'

const IDLE_MS = 2 * 60 * 1000 // Lock after 2 minutes of inactivity

export default function PinLock() {
  const { pathname } = useLocation()
  const session = getSession()
  const userId = session?.user.id
  const storageKey = userId ? `ajopay_pin_${userId}` : ''

  const [savedPin, setSavedPin] = useState<string | null>(() =>
    storageKey ? localStorage.getItem(storageKey) : null
  )
  const [locked, setLocked] = useState<boolean>(() => Boolean(userId && !savedPin) || Boolean(savedPin))
  const [step, setStep] = useState<'create' | 'confirm' | 'unlock'>(() =>
    savedPin ? 'unlock' : 'create'
  )
  const [changing, setChanging] = useState(false)
  const [digits, setDigits] = useState('')
  const [firstPin, setFirstPin] = useState('')
  const [error, setError] = useState('')
  const hiddenAt = useRef<number | null>(null)

  // Re-check session & PIN whenever route changes (e.g., right after login/register)
  useEffect(() => {
    if (!userId) {
      setLocked(false)
      return
    }
    const existing = localStorage.getItem(`ajopay_pin_${userId}`)
    setSavedPin(existing)
    if (!existing) {
      setStep('create')
      setLocked(true)
    }
  }, [userId, pathname])

  // Listen for "Change PIN" trigger from Account page
  useEffect(() => {
    const onChangePin = () => {
      setDigits('')
      setFirstPin('')
      setError('')
      setChanging(true)
      setStep('create')
      setLocked(true)
    }
    window.addEventListener('ajopay:change-pin', onChangePin)
    return () => window.removeEventListener('ajopay:change-pin', onChangePin)
  }, [])

  // Track inactivity & app backgrounding
  useEffect(() => {
    if (!userId || !savedPin) return

    let timer: ReturnType<typeof setTimeout>
    const resetTimer = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        setDigits('')
        setError('')
        setChanging(false)
        setStep('unlock')
        setLocked(true)
      }, IDLE_MS)
    }

    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt.current = Date.now()
      } else if (hiddenAt.current && Date.now() - hiddenAt.current >= IDLE_MS) {
        setDigits('')
        setError('')
        setChanging(false)
        setStep('unlock')
        setLocked(true)
      }
    }

    const events = ['touchstart', 'mousedown', 'keydown', 'scroll']
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }))
    document.addEventListener('visibilitychange', onVisibility)
    resetTimer()

    return () => {
      clearTimeout(timer)
      events.forEach((ev) => window.removeEventListener(ev, resetTimer))
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [userId, savedPin])

  if (!session || !locked) return null

  const handleDigit = (d: string) => {
    if (digits.length >= 4) return
    const next = digits + d
    setDigits(next)
    setError('')

    if (next.length === 4) {
      setTimeout(() => processPin(next), 120)
    }
  }

  const processPin = (code: string) => {
    if (step === 'create') {
      setFirstPin(code)
      setDigits('')
      setStep('confirm')
      return
    }

    if (step === 'confirm') {
      if (code !== firstPin) {
        setError('PINs did not match. Try again.')
        setDigits('')
        setFirstPin('')
        setStep('create')
        return
      }
      localStorage.setItem(storageKey, code)
      setSavedPin(code)
      setDigits('')
      setChanging(false)
      setLocked(false)
      return
    }

    if (step === 'unlock') {
      if (code === savedPin) {
        setDigits('')
        setLocked(false)
      } else {
        setError('Incorrect PIN. Please try again.')
        setDigits('')
      }
    }
  }

  const handleLogout = () => {
    clearSession()
    window.location.assign('/login')
  }

  const handleCancelChange = () => {
    setDigits('')
    setFirstPin('')
    setError('')
    setChanging(false)
    setLocked(false)
  }

  const titles = {
    create: changing ? 'Enter your new 4-digit PIN' : 'Create a 4-digit PIN',
    confirm: 'Confirm your 4-digit PIN',
    unlock: `Welcome back, ${session.user.name.split(' ')[0]}`,
  }

  const subtitles = {
    create: changing
      ? 'Choose a new 4-digit unlock PIN'
      : 'Set a quick unlock PIN to protect your wallet',
    confirm: 'Re-enter your PIN to finish setup',
    unlock: 'Enter your 4-digit PIN to unlock Ajopay',
  }

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col justify-between bg-navy p-6 text-white">
      <div className="pt-4">
        <Logo light />
        <h1 className="mt-8 text-2xl font-bold">{titles[step]}</h1>
        <p className="mt-1 text-sm text-blue-200">{subtitles[step]}</p>

        {/* 4 PIN dots */}
        <div className="mt-8 flex justify-center gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-4 w-4 rounded-full border-2 border-white transition-all ${
                i < digits.length ? 'scale-110 bg-white' : 'bg-transparent'
              }`}
            />
          ))}
        </div>

        {error && <p className="mt-4 text-center text-sm font-semibold text-red-300">{error}</p>}
      </div>

      {/* Numeric Keypad */}
      <div className="pb-4">
        <div className="grid grid-cols-3 gap-3 text-center text-2xl font-bold">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigit(num)}
              className="rounded-2xl bg-white/10 py-4 active:bg-white/25"
            >
              {num}
            </button>
          ))}
          {changing ? (
            <button
              type="button"
              onClick={handleCancelChange}
              className="rounded-2xl py-4 text-xs font-semibold text-blue-200 underline"
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-2xl py-4 text-xs font-semibold text-blue-200 underline"
            >
              Sign out
            </button>
          )}
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="rounded-2xl bg-white/10 py-4 active:bg-white/25"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setDigits((prev) => prev.slice(0, -1))}
            className="rounded-2xl bg-white/10 py-4 text-xl active:bg-white/25"
            aria-label="Backspace"
          >
            ⌫
          </button>
        </div>
      </div>
    </div>
  )
}
