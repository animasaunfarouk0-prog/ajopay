import { useState } from 'react'
import { Link } from 'react-router-dom'
import Header from '../components/Header'
import Card from '../components/Card'
import TxList from '../components/TxList'
import Alert from '../components/Alert'
import { naira, useApi, type Line } from '../lib/wallet'

export default function Wallet() {
  const wallet = useApi<{ balance: number }>('/wallet')
  const me = useApi<{ name: string; trustScore: number; kycTier: string | number }>('/auth/me')
  const tx = useApi<Line[]>('/wallet/transactions?limit=5')
  const error = wallet.error ?? me.error ?? tx.error
  const [hidden, setHidden] = useState(localStorage.getItem('hideBalance') === '1')
  const toggle = () => { localStorage.setItem('hideBalance', hidden ? '0' : '1'); setHidden(!hidden) }

  return (
    <main className="mx-auto min-h-screen max-w-md bg-slate-50 pb-6 font-sans">
      <header className="bg-navy p-5 pb-16 text-white">
        <Header />
        <p className="mt-4 text-blue-200">Welcome back,</p>
        <h1 className="text-3xl font-bold">{me.data?.name.split(' ')[0] ?? '…'}</h1>
      </header>

      <div className="-mt-10 space-y-4 px-4">
        {error && <Alert title={error} />}

        <Card>
          <p className="text-slate-500">Wallet balance</p>
          <p className="my-2 text-4xl font-bold text-navy">
            {hidden ? '₦ ••••••' : wallet.data ? naira(wallet.data.balance) : '…'}
          </p>
          <div className="flex gap-4 font-semibold text-navy">
            <button onClick={toggle}>{hidden ? 'Show' : 'Hide'} balance</button>
            <button onClick={() => { wallet.reload(); tx.reload() }} disabled={wallet.loading}>
              {wallet.loading ? 'Refreshing…' : '↻ Refresh'}
            </button>
          </div>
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
            {me.data && Number(me.data.kycTier) < 3 && (
              <Link to="/account" className="font-semibold text-navy underline">Upgrade</Link>
            )}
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
