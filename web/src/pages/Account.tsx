import { useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Card from '../components/Card'
import Button from '../components/Button'
import { clearSession } from '../lib/api'
import { useApi } from '../lib/wallet'

export default function Account() {
  const navigate = useNavigate()
  const { data, error } = useApi<{ name: string; email: string; kycTier: number; trustScore: number }>('/auth/me')

  return (
    <main className="mx-auto min-h-screen max-w-md bg-slate-50 pb-6 font-sans">
      <header className="bg-navy p-5 text-white">
        <Header />
        <h1 className="mt-4 text-3xl font-bold">Account</h1>
      </header>
      <div className="space-y-4 p-4">
        {error && <p role="alert" className="text-rose-700">{error}</p>}
        <Card>
          <h2 className="text-xl font-bold">{data?.name ?? '…'}</h2>
          <p className="text-slate-500">{data?.email}</p>
        </Card>
        <Card className="space-y-2">
          <p>KYC tier: <b>{data?.kycTier ?? '…'}</b></p>
          <p>Trust score: <b>{data?.trustScore ?? '…'}/100</b></p>
        </Card>
        <Button variant="secondary" onClick={() => { clearSession(); navigate('/login') }}>Log out</Button>
      </div>
    </main>
  )
}