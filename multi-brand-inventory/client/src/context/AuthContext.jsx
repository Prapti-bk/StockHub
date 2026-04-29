import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api, { setAccessToken, clearAccessToken } from '../api/axios'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  // admin holds public info only — no tokens
  const [admin, setAdmin]       = useState(null)
  const [loading, setLoading]   = useState(true)  // true while we attempt silent refresh on mount

  // ── Attempt silent refresh on app load ──────────────────────────────────
  // If the user has a valid httpOnly refresh cookie, this will restore their session
  const tryRestoreSession = useCallback(async () => {
    try {
      const { data } = await api.post('/auth/refresh')
      setAccessToken(data.accessToken)
      setAdmin(data.admin)
    } catch {
      // No valid refresh token — user needs to log in
      clearAccessToken()
      setAdmin(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { tryRestoreSession() }, [tryRestoreSession])

  // ── Login ────────────────────────────────────────────────────────────────
  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    setAccessToken(data.accessToken)
    setAdmin(data.admin)
  }

  // ── Logout ───────────────────────────────────────────────────────────────
  const logout = async () => {
    try { await api.post('/auth/logout') } catch { /* ignore */ }
    clearAccessToken()
    setAdmin(null)
  }

  return (
    <AuthContext.Provider value={{ admin, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
