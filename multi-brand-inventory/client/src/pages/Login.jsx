import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

const inputStyle = {
  width: '100%',
  background: 'var(--bg-base)',
  border: '1px solid var(--border)',
  color: 'var(--text-primary)',
  borderRadius: '8px',
  padding: '10px 14px',
  fontSize: '14px',
  outline: 'none',
  transition: 'border-color 0.15s',
}

export default function Login() {
  const { login }   = useAuth()
  const [tab, setTab]         = useState('login')
  const [form, setForm]       = useState({ name: '', email: '', password: '' })
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleLogin = async (e) => {
    e.preventDefault(); setError(''); setLoading(true)
    try {
      await login(form.email, form.password)
      // No navigate() here — App.jsx reacts to admin state change
      // and the /login route redirects to /dashboard automatically
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check your credentials.')
    } finally { setLoading(false) }
  }

  const handleSignup = async (e) => {
    e.preventDefault(); setError(''); setSuccess(''); setLoading(true)
    try {
      const { data } = await api.post('/auth/signup', {
        name:     form.name,
        email:    form.email,
        password: form.password,
      })
      setSuccess(data.message)
      setForm({ name: '', email: '', password: '' })
    } catch (err) {
      setError(err.response?.data?.message || 'Signup failed.')
    } finally { setLoading(false) }
  }

  const focusBorder = e => e.target.style.borderColor = 'var(--accent)'
  const blurBorder  = e => e.target.style.borderColor = 'var(--border)'

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(160deg, #0d1117 0%, #111827 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: '16px', padding: '40px', width: '100%', maxWidth: '420px',
      }}>
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
            StockHub
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Admin Panel</p>
        </div>

        {/* Tabs */}
        <div className="flex mb-6" style={{ borderBottom: '1px solid var(--border)' }}>
          {['login', 'signup'].map(t => (
            <button key={t} onClick={() => { setTab(t); setError(''); setSuccess('') }}
              style={{
                flex: 1, padding: '8px', fontSize: '13px', fontWeight: 600,
                background: 'transparent', border: 'none', cursor: 'pointer',
                borderBottom: tab === t ? '2px solid var(--accent)' : '2px solid transparent',
                color: tab === t ? 'var(--accent)' : 'var(--text-muted)',
                transition: 'all 0.15s',
              }}>
              {t === 'login' ? 'Sign In' : 'Sign Up'}
            </button>
          ))}
        </div>

        {/* Alerts */}
        {error && (
          <div style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger)' }}
            className="text-sm px-4 py-3 rounded-lg mb-4">{error}</div>
        )}
        {success && (
          <div style={{ background: 'var(--success-bg)', border: '1px solid var(--success-border)', color: 'var(--success)' }}
            className="text-sm px-4 py-3 rounded-lg mb-4">{success}</div>
        )}

        {/* ── Login Form ── */}
        {tab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Email Address</label>
              <input type="email" required placeholder="you@example.com"
                value={form.email} onChange={e => set('email', e.target.value)}
                style={inputStyle} onFocus={focusBorder} onBlur={blurBorder} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Password</label>
              <input type="password" required placeholder="••••••••"
                value={form.password} onChange={e => set('password', e.target.value)}
                style={inputStyle} onFocus={focusBorder} onBlur={blurBorder} />
            </div>
            <button type="submit" disabled={loading} style={{
              width: '100%', background: loading ? 'var(--accent-muted)' : 'var(--accent)',
              color: '#fff', border: 'none', borderRadius: '8px', padding: '11px',
              fontSize: '14px', fontWeight: '600', cursor: loading ? 'not-allowed' : 'pointer',
              marginTop: '8px', transition: 'background 0.15s',
            }}
              onMouseEnter={e => { if (!loading) e.currentTarget.style.background = 'var(--accent-hover)' }}
              onMouseLeave={e => { if (!loading) e.currentTarget.style.background = 'var(--accent)' }}>
              {loading ? 'Signing in…' : 'Sign In →'}
            </button>
          </form>
        )}

        {/* ── Sign Up Form ── */}
        {tab === 'signup' && (
          <form onSubmit={handleSignup} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Full Name</label>
              <input type="text" required placeholder="Your name"
                value={form.name} onChange={e => set('name', e.target.value)}
                style={inputStyle} onFocus={focusBorder} onBlur={blurBorder} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Email Address</label>
              <input type="email" required placeholder="you@example.com"
                value={form.email} onChange={e => set('email', e.target.value)}
                style={inputStyle} onFocus={focusBorder} onBlur={blurBorder} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Password</label>
              <input type="password" required minLength={6} placeholder="Min. 6 characters"
                value={form.password} onChange={e => set('password', e.target.value)}
                style={inputStyle} onFocus={focusBorder} onBlur={blurBorder} />
            </div>
            <div style={{
              background: 'var(--accent-subtle)', border: '1px solid var(--border-strong)',
              borderRadius: '8px', padding: '10px 14px', fontSize: '12px', color: 'var(--text-muted)',
            }}>
              ℹ Your account will be reviewed by the Super Admin before you can log in.
            </div>
            <button type="submit" disabled={loading} style={{
              width: '100%', background: loading ? 'var(--accent-muted)' : 'var(--accent)',
              color: '#fff', border: 'none', borderRadius: '8px', padding: '11px',
              fontSize: '14px', fontWeight: '600', cursor: loading ? 'not-allowed' : 'pointer',
              marginTop: '8px', transition: 'background 0.15s',
            }}>
              {loading ? 'Creating account…' : 'Request Access →'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
