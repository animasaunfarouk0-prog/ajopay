import type { ReactNode } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Auth from './pages/Auth'
import Wallet from './pages/Wallet'
import Password from './pages/Password'
import Transactions from './pages/Transactions'
import Fund from './pages/Fund'
import Payment from './pages/Payment'
import { GroupList, CreateGroup, GroupPage } from './pages/Groups'
import Account from './pages/Account'
import Admin from './pages/Admin'
import NotFound from './pages/NotFound'
import PinLock from './components/PinLock'
import { getSession } from './lib/api'


function Private({ children }: { children: ReactNode }) {
  return getSession() ? children : <Navigate to="/login" />
}

export default function App() {
  return (
    <BrowserRouter>
      <PinLock/>
      <Routes>
        <Route path="/login" element={<Auth key="login" mode="login" />} />
        <Route path="/register" element={<Auth key="register" mode="register" />} />
        <Route path="/wallet" element={<Private><Wallet /></Private>} />
        <Route path="/forgot-password" element={<Password key="forgot" mode="forgot" />} />
        <Route path="/reset-password" element={<Password key="reset" mode="reset" />} />
        <Route path="/transactions" element={<Private><Transactions /></Private>} />
        <Route path="/fund" element={<Private><Fund /></Private>} />
        <Route path="/payment" element={<Private><Payment /></Private>} />
        <Route path="/groups" element={<Private><GroupList /></Private>} />
        <Route path="/groups/new" element={<Private><CreateGroup /></Private>} />
        <Route path="/groups/:id" element={<Private><GroupPage /></Private>} />
        <Route path="/account" element={<Private><Account /></Private>} />
        <Route path="/admin" element={<Private><Admin /></Private>} />
        <Route path="/" element={<Navigate to={getSession() ? '/wallet' : '/login'} />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}
