import { Link } from 'react-router-dom'
import Logo from '../components/Logo'
import { getSession } from '../lib/api'

export default function NotFound() {
  const loggedIn = !!getSession()

  return (
    <main className="mx-auto min-h-screen max-w-md space-y-4 bg-slate-50 p-6 pt-24 text-center font-sans">
      <Logo />
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="text-slate-500">The address you followed doesn’t lead anywhere in ajopay.</p>
      <Link to={loggedIn ? '/wallet' : '/login'} className="block rounded-xl bg-navy py-3.5 font-semibold text-white">
        {loggedIn ? 'Go to wallet' : 'Log in'}
      </Link>
      {!loggedIn && (
        <Link to="/register" className="block rounded-xl bg-stone-100 py-3.5 font-semibold">Create account</Link>
      )}
    </main>
  )
}