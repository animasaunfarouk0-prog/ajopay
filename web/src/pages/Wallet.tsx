import { useRef, useState } from 'react'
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

  // Pull-to-refresh state
  const [pullY, setPullY] = useState(0)
  const startY = useRef(0)
  const pulling = useRef(false)
  const isRefreshing = wallet.loading || tx.loading || me.loading

  const handleRefresh = () => {
    wallet.reload()
    tx.reload()
    me.reload()
  }

  const onTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY === 0 && !isRefreshing) {
      startY.current = e.touches[0].clientY
      pulling.current = true
    }
  }

  const onTouchMove = (e: React.TouchEvent) => {
    if (!pulling.current) return
    const dy = e.touches[0].clientY - startY.current
    if (dy > 0 && window.scrollY === 0) {
      // Dampen pull distance up to 80px max
      setPullY(Math.min(80, dy * 0.45))
    } else {
      pulling.current = false
      setPullY(0)
    }
  }

  const onTouchEnd = () => {
    if (!pulling.current) return
    pulling.current = false
    if (pullY >= 55) {
      handleRefresh()
    }
    setPullY(0)
  }

  return (
    <main
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      className="relative mx-auto min-h-screen max-w-md bg-slate-50 pb-6 font-sans"
    >
      {/* OPay-style pull-down spinner */}
      <div
        className="pointer-events-none fixed left-0 right-0 top-3 z-50 flex justify-center transition-all duration-150"
        style={{
          opacity: pullY > 10 || isRefreshing ? 1 : 0,
          transform: `translateY(${isRefreshing ? 12 : Math.max(0, pullY - 24)}px)`,
        }}
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md">
          <div
            className={`h-5 w-5 rounded-full border-2 border-navy border-t-transparent ${
              isRefreshing ? 'animate-spin' : ''
            }`}
            style={!isRefreshing ? { transform: `rotate(${pullY * 4}deg)` } : undefined}
          />
        </div>
      </div>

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
            <button onClick={handleRefresh} disabled={isRefreshing}>
              {isRefreshing ? 'Refreshing…' : '↻ Refresh'}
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
