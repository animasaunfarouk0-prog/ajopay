import { useEffect, useState } from 'react'
import Logo from './Logo'

export default function Splash() {
  const [show, setShow] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setShow(false), 1500)
    return () => clearTimeout(timer)
  }, [])

  if (!show) return null

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-navy">
      <div className="animate-pulse"><Logo light /></div>
    </div>
  )
}