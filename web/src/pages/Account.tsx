import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Card from '../components/Card'
import Button from '../components/Button'
import Input from '../components/Input'
import Alert from '../components/Alert'
import { notify } from '../components/Popups'
import { api, clearSession, getSession } from '../lib/api'
import {
  disableBiometric,
  hasBiometricEnabled,
  isBiometricSupported,
  registerBiometric,
} from '../lib/biometrics'
import { useApi } from '../lib/wallet'

export default function Account() {
  const navigate = useNavigate()
  const session = getSession()
  const { data, error, reload } = useApi<{ name: string; email: string; kycTier: number; trustScore: number }>('/auth/me')
  const [bioSupported, setBioSupported] = useState(false)
  const [bioActive, setBioActive] = useState(() =>
    session ? hasBiometricEnabled(session.user.id) : false
  )

  useEffect(() => {
    isBiometricSupported().then(setBioSupported)
  }, [])

  const toggleBiometric = async () => {
    if (!session) return
    if (bioActive) {
      disableBiometric(session.user.id)
      setBioActive(false)
      notify('Fingerprint unlock disabled', 'info')
      return
    }
    try {
      const ok = await registerBiometric(session.user)
      if (ok) {
        setBioActive(true)
        notify('Fingerprint unlock enabled!', 'success')
      }
    } catch (err) {
      notify((err as Error).message || 'Could not enable fingerprint')
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-md bg-slate-50 pb-6 font-sans">
      <header className="bg-navy p-5 text-white">
        <Header />
        <h1 className="mt-4 text-3xl font-bold">Account</h1>
      </header>
      <div className="space-y-4 p-4">
        {error && <Alert title={error} />}
        <Card>
          <h2 className="text-xl font-bold">{data?.name ?? '…'}</h2>
          <p className="text-slate-500">{data?.email}</p>
        </Card>
        <Card className="space-y-2">
          <p>KYC tier: <b>{data?.kycTier ?? '…'}</b></p>
          <p>Trust score: <b>{data?.trustScore ?? '…'}/100</b></p>
        </Card>

        {data && data.kycTier < 3 && (
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault()
              try {
                await api('/auth/kyc', { testId: new FormData(e.currentTarget).get('testId') })
                reload()
                notify('Your tier has been upgraded', 'success')
              } catch (err) {
                notify((err as Error).message)
              }
            }}
          >
            <Input
              label="Demo ID: any 11 digits, NOT your real NIN"
              name="testId"
              inputMode="numeric"
              pattern="[0-9]{11}"
              required
            />
            <Button type="submit">Upgrade to Tier {data.kycTier + 1}</Button>
          </form>
        )}

        <Button
          variant="secondary"
          onClick={() => window.dispatchEvent(new Event('ajopay:change-pin'))}
        >
          Change 4-digit PIN
        </Button>

        {bioSupported && (
          <Button variant="secondary" onClick={toggleBiometric}>
            {bioActive ? 'Disable Fingerprint Unlock' : 'Enable Fingerprint Unlock'}
          </Button>
        )}

        <Button variant="secondary" onClick={() => { clearSession(); navigate('/login') }}>
          Log out
        </Button>
      </div>
    </main>
  )
}
