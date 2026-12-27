import { useState } from 'react'
import Header from '../components/Header'
import TxList from '../components/TxList'
import { useApi, type Line } from '../lib/wallet'

const LIMIT = 5

export default function Transactions() {
  const [page, setPage] = useState(1)
  const { data, error } = useApi<Line[]>(`/wallet/transactions?page=${page}&limit=${LIMIT}`)
  const button = 'font-semibold text-navy disabled:text-slate-400'

  return (
    <main className="mx-auto min-h-screen max-w-md bg-slate-50 pb-6 font-sans">
      <header className="bg-navy p-5 text-white">
        <Header />
        <h1 className="mt-4 text-3xl font-bold">Transactions</h1>
        <p className="text-blue-200">Your wallet activity</p>
      </header>

      <div className="space-y-4 p-4">
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-700">{error}</p>}
        {data ? <TxList lines={data} /> : !error && <p>Loading…</p>}

        <div className="flex items-center justify-between">
          <button className={button} disabled={page === 1} onClick={() => setPage(page - 1)}>‹ Previous</button>
          <span>Page {page}</span>
          <button className={button} disabled={!data || data.length < LIMIT} onClick={() => setPage(page + 1)}>Next ›</button>
        </div>
      </div>
    </main>
  )
}