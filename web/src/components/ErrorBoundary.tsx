import { Component, type ReactNode } from 'react'
import Logo from './Logo'

export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <main className="mx-auto min-h-screen max-w-md space-y-4 bg-slate-50 p-6 pt-24 text-center font-sans">
        <Logo />
        <h1 className="text-3xl font-bold">Something went wrong</h1>
        <p className="text-slate-500">We couldn’t show this page. Try again, or head back to your wallet.</p>
        <button onClick={() => window.location.reload()}
          className="w-full rounded-xl bg-navy py-3.5 font-semibold text-white">
          Try again
        </button>
        <a href="/wallet" className="block rounded-xl bg-stone-100 py-3.5 font-semibold">Go to wallet</a>
      </main>
    )
  }
}