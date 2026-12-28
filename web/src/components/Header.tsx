import { useState } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import Logo from './Logo'
import { clearSession, getSession } from '../lib/api'

const links = [
  ['/wallet', 'Wallet'],
  ['/fund', 'Fund wallet'],
  ['/transactions', 'Transactions'],
  ['/groups', 'Groups'],
  ['/account', 'Account'],
  ['/login', 'Log out'],
]

export default function Header() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate() // <-- ADDED
  const { pathname } = useLocation() // <-- ADDED
  const isAdmin = getSession()?.user.role === 'ADMIN'
  const visibleLinks = isAdmin ? [...links.slice(0, -1), ['/admin', 'Admin'], links[links.length - 1]] : links

  return (
    <div>
      <div className="flex items-center justify-between">
        {/* <-- ADDED: Back button on subpages */}
        <div className="flex items-center gap-3">
          {pathname !== '/wallet' && (
            <button
              onClick={() => navigate(-1)}
              aria-label="Back"
              className="text-2xl font-bold text-white"
            >
              ←
            </button>
          )}
          <Logo light />
        </div>
        <button onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open} className="text-3xl text-white">
          {open ? '✕' : '☰'}
        </button>
      </div>
      {open && (
        <nav className="mt-4 rounded-xl bg-white p-2">
          {visibleLinks.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => {
                if (to === '/login') clearSession()
                setOpen(false)
              }}
              className={({ isActive }) => `block rounded-lg p-3 font-semibold text-navy ${isActive ? 'bg-stone-100' : ''}`}
            >
              {label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}
