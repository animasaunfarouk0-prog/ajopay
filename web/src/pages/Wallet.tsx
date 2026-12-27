import { Link } from 'react-router-dom'
import Header from '../components/Header'
import Card from '../components/Card'
import TxList from '../components/TxList'
import { naira, useApi, type Line } from '../lib/wallet'

export default function Wallet() {
  const wallet = useApi<{ balance: number }>('/wallet')
  const me = useApi<{ name: string; trustScore: number; kycTier: string | number }>('/auth/me')
  const tx = useApi<Line[]>('/wallet/transactions?limit=5')
  const error = wallet.error ?? me.error ?? tx.error

  return (
    <main className="mx-auto min-h-screen max-w-md bg-slate-50 pb-6 font-sans">
      <header className="bg-navy p-5 pb-16 text-white">
        <Header />
        <p className="mt-4 text-blue-200">Welcome back,</p>
        <h1 className="text-3xl font-bold">{me.data?.name.split(' ')[0] ?? '…'}</h1>
      </header>

      <div className="-mt-10 space-y-4 px-4">
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-700">{error}</p>}

        <Card>
          <p className="text-slate-500">Wallet balance</p>
          <p className="my-2 text-4xl font-bold text-navy">
            {wallet.data ? naira(wallet.data.balance) : '…'}
          </p>
          <div className="mt-4 flex gap-3 text-center font-semibold">
            <Link to="/fund" className="flex-1 rounded-xl bg-navy py-3.5 text-white">Fund wallet</Link>
            <Link to="/groups" className="flex-1 py-3.5 text-navy">Go to Groups</Link>
          </div>
        </Card>

        <Card className="grid grid-cols-2 divide-x">
          <div>
            <p className="text-slate-500">Trust score</p>
            <p className="text-3xl font-bold text-navy">{me.data?.trustScore ?? '…'}/100</p>
          </div>
          <div className="pl-5">
            <p className="text-slate-500">KYC tier</p>
            <p className="text-3xl font-bold text-navy">{me.data?.kycTier ?? '…'}</p>
          </div>
        </Card>

        <div className="flex justify-between font-bold text-navy">
          <h2 className="text-xl">Recent transactions</h2>
          <Link to="/transactions">View all</Link>
        </div>

        {tx.data ? <TxList lines={tx.data} /> : <p>Loading…</p>}
      </div>
    </main>
  )
}