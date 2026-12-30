import { NavLink } from 'react-router-dom'

const items = [
  ['/wallet', '🏠', 'Home'],
  ['/groups', '👥', 'Groups'],
  ['/transactions', '🧾', 'History'],
  ['/account', '👤', 'Account'],
]

export default function BottomNav() {
  return (
    <nav data-bottom className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-md border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
      {items.map(([to, icon, label]) => (
        <NavLink key={to} to={to}
          className={({ isActive }) => `flex flex-1 flex-col items-center py-2 text-xs ${isActive ? 'font-bold text-navy' : 'text-slate-400'}`}>
          <span aria-hidden className="text-xl">{icon}</span>
          {label}
        </NavLink>
      ))}
    </nav>
  )
}