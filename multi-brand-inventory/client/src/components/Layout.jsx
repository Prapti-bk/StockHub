import { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import SplashScreen from './SplashScreen'

export default function Layout() {
  const [showSplash, setShowSplash] = useState(false)
  const location = useLocation()

  useEffect(() => {
    // Show splash only once per session, and only when landing on /dashboard
    const hasSeenSplash = sessionStorage.getItem('splashShown')
    if (!hasSeenSplash && location.pathname === '/dashboard') {
      setShowSplash(true)
      sessionStorage.setItem('splashShown', 'true')
    }
  }, [location.pathname])

  if (showSplash) {
    return <SplashScreen onDone={() => setShowSplash(false)} />
  }

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--bg-base)' }}>
      <Sidebar />
      <main className="flex-1 p-8 overflow-auto page-enter" style={{ color: 'var(--text-primary)' }}>
        <Outlet />
      </main>
    </div>
  )
}
