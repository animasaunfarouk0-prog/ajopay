import { useState } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import Logo from './Logo'
import BottomNav from './BottomNav'
import { clearSession, getSession } from '../lib/api'

const tabs = ['/wallet', '/groups', '/transactions', '/account']

export default function Header() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isAdmin = getSession()?.user.role === 'ADMIN'
  const links = [
    ['/fund', 'Fund wallet'],
    ...(isAdmin ? [['/admin', 'Admin']] : []),
    ['/login', 'Log out'],
  ]

  return (
    <div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {!tabs.includes(pathname) && (
            <button onClick={() => navigate(-1)} aria-label="Back" className="text-2xl font-bold text-white">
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
          {links.map(([to, label]) => (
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
      <BottomNav />
    </div>
  )
}