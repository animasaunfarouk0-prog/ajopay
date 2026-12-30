import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { api, clearSession, getSession } from '../lib/api'
import { hasBiometricEnabled, verifyBiometric } from '../lib/biometrics'
import Logo from './Logo'

const LENGTH = 6
const IDLE_MS = 2 * 60 * 1000
const LAST_ACTIVE_KEY = 'ajopay_last_active'

const markActive = () => localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()))
const isIdle = () => Date.now() - Number(localStorage.getItem(LAST_ACTIVE_KEY) || 0) >= IDLE_MS

type Step = 'unlock' | 'verify-old' | 'create' | 'confirm' | 'forgot'

export default function PinLock() {
  useLocation() // re-check the session on every page change
  const userId = getSession()?.user.id
  return userId ? <Lock key={userId} userId={userId} /> : null
}

function Lock({ userId }: { userId: string }) {
  const flag = `ajopay_has_lock_${userId}`
  const [locked, setLocked] = useState(() => localStorage.getItem(flag) !== '1' || isIdle())
  const [step, setStep] = useState<Step>('unlock')
  const [digits, setDigits] = useState('')
  const [oldPin, setOldPin] = useState('')
  const [firstPin, setFirstPin] = useState('')
  const [changing, setChanging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const lockNow = useCallback(() => {
    setDigits('')
    setError('')
    setChanging(false)
    setStep((s) => (s === 'create' || s === 'confirm' ? 'create' : 'unlock'))
    setLocked(true)
  }, [])

const open = () => {
  markActive()
  setStep('unlock')
  setDigits('')
  setOldPin('')
  setFirstPin('')
  setError('')
  setChanging(false)
  setLocked(false)
}

  // The server decides whether this account has an app PIN
  useEffect(() => {
    api<{ hasLockPin: boolean }>('/auth/me')
      .then((me) => {
        if (me.hasLockPin) {
          localStorage.setItem(flag, '1')
        } else {
          localStorage.removeItem(flag)
          setStep('create')
          setLocked(true)
        }
      })
      .catch((err) => setError((err as Error).message))
  }, [flag])

  useEffect(() => {
    const onChange = () => {
      lockNow()
      setChanging(true)
      setStep('verify-old')
    }
    window.addEventListener('ajopay:change-pin', onChange)
    return () => window.removeEventListener('ajopay:change-pin', onChange)
  }, [lockNow])

  // Lock after inactivity or time in the background
  useEffect(() => {
    if (locked) return
    let timer = setTimeout(lockNow, IDLE_MS)
    markActive()
    const active = () => {
      markActive()
      clearTimeout(timer)
      timer = setTimeout(lockNow, IDLE_MS)
    }
    const visibility = () => {
      if (!document.hidden && isIdle()) lockNow()
    }
    const events = ['touchstart', 'mousedown', 'keydown', 'scroll']
    events.forEach((e) => window.addEventListener(e, active, { passive: true }))
    document.addEventListener('visibilitychange', visibility)
    return () => {
      clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, active))
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [locked, lockNow])

  if (!locked) return null

  async function submit(code: string) {
    setDigits('')
    if (step === 'verify-old') {
      setOldPin(code)
      setStep('create')
      return
    }
    if (step === 'create') {
      setFirstPin(code)
      setStep('confirm')
      return
    }
    if (step === 'confirm' && code !== firstPin) {
      setError('PINs did not match. Try again.')
      setStep('create')
      return
    }
    setBusy(true)
    try {
      if (step === 'confirm') {
        await api('/auth/lock-pin', { pin: code, currentPin: changing ? oldPin : undefined })
        localStorage.setItem(flag, '1')
      } else {
        await api('/auth/lock-pin/verify', { pin: code })
      }
      open()
    } catch (err) {
      const msg = (err as Error).message
      if (msg.includes('create a 6-digit')) {
        localStorage.removeItem(flag)
        setStep('create')
      } else {
        setError(msg)
        if (step === 'confirm') setStep(changing ? 'verify-old' : 'create')
      }
    } finally {
      setBusy(false)
    }
  }

  function press(d: string) {
    if (busy || digits.length >= LENGTH) return
    const next = digits + d
    setDigits(next)
    setError('')
    if (next.length === LENGTH) setTimeout(() => submit(next), 120)
  }

  async function fingerprint() {
    setError('')
    try {
      if (await verifyBiometric(userId)) open()
    } catch {
      setError("Fingerprint wasn't confirmed. Try again or use your PIN.")
    }
  }

  async function forgot(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api('/auth/lock-pin/reset', { password: new FormData(e.currentTarget).get('password') })
      localStorage.removeItem(flag)
      setStep('create')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function signOut() {
    localStorage.removeItem(LAST_ACTIVE_KEY)
    clearSession()
    window.location.assign('/login')
  }

  const titles: Record<Step, string> = {
    unlock: 'Welcome back',
    'verify-old': 'Enter your current app PIN',
    create: 'Create a 6-digit app PIN',
    confirm: 'Confirm your app PIN',
    forgot: 'Reset your app PIN',
  }

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col justify-between overflow-y-auto bg-navy p-6 text-white">
      <div className="pt-4">
        <Logo light />
        <h1 className="mt-8 text-2xl font-bold">{titles[step]}</h1>
        {step !== 'forgot' && (
          <div className="mt-8 flex justify-center gap-4">
            {Array.from({ length: LENGTH }, (_, i) => (
              <div key={i} className={`h-4 w-4 rounded-full border-2 border-white ${i < digits.length ? 'bg-white' : ''}`} />
            ))}
          </div>
        )}
        {step === 'unlock' && hasBiometricEnabled(userId) && (
          <button type="button" onClick={fingerprint} className="mx-auto mt-6 block rounded-full bg-white/15 px-5 py-2.5 text-sm font-semibold">
            Use fingerprint
          </button>
        )}
        {step === 'unlock' && (
          <button type="button" onClick={() => { setError(''); setStep('forgot') }} className="mx-auto mt-4 block text-sm underline">
            Forgot PIN?
          </button>
        )}
        {error && <p className="mt-4 break-words text-center text-sm font-semibold text-red-300">{error}</p>}
      </div>

      {step === 'forgot' ? (
        <form onSubmit={forgot} className="space-y-3 pb-4">
          <input name="password" type="password" required autoComplete="current-password" placeholder="Your account password" className="w-full rounded-xl p-3 text-navy" />
          <button disabled={busy} className="w-full rounded-xl bg-white py-3 font-semibold text-navy">Continue</button>
          <button type="button" onClick={() => setStep('unlock')} className="w-full text-sm underline">Back</button>
          <button type="button" onClick={signOut} className="w-full text-sm underline">Sign out</button>
        </form>
      ) : (
        <div className="grid grid-cols-3 gap-3 pb-4 text-2xl font-bold">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button key={n} type="button" disabled={busy} onClick={() => press(n)} className="rounded-2xl bg-white/10 py-4 active:bg-white/25">{n}</button>
          ))}
          <button type="button" onClick={changing ? open : signOut} className="text-xs font-semibold underline">
            {changing ? 'Cancel' : 'Sign out'}
          </button>
          <button type="button" disabled={busy} onClick={() => press('0')} className="rounded-2xl bg-white/10 py-4 active:bg-white/25">0</button>
          <button type="button" aria-label="Backspace" onClick={() => setDigits((p) => p.slice(0, -1))} className="rounded-2xl bg-white/10 py-4 active:bg-white/25">⌫</button>
        </div>
      )}
    </div>
  )
}