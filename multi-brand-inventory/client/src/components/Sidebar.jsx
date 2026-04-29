import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const BASE_LINKS = [
  { to: '/dashboard', label: 'Dashboard'         },
  { to: '/brands',    label: 'Brands'            },
  { to: '/products',  label: 'Products'          },
  { to: '/inventory', label: 'Inventory'         },
  { to: '/inward',    label: 'Inward'            },
  { to: '/orders',    label: 'Orders & Dispatch' },
]

const SUPER_LINKS = [
  { to: '/users', label: 'Users' },
]

export default function Sidebar() {
  const { admin, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const links = admin?.role === 'SUPER_ADMIN'
    ? [...BASE_LINKS, ...SUPER_LINKS]
    : BASE_LINKS

  return (
    <aside style={{ background: 'var(--bg-subtle)', borderRight: '1px solid var(--border)' }}
      className="w-64 min-h-screen flex flex-col">

      {/* Logo */}
      <div className="p-6" style={{ borderBottom: '1px solid var(--border)' }}>
        <h1 className="text-base font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>
          StockHub
        </h1>
        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          {admin?.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin Panel'}
        </p>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 p-4 space-y-1">
        {links.map(({ to, label }) => (
          <NavLink key={to} to={to} style={({ isActive }) => ({
            display: 'block', padding: '10px 16px', borderRadius: '8px',
            fontSize: '14px', transition: 'background 0.15s',
            background: isActive ? 'var(--accent-muted)' : 'transparent',
            color:      isActive ? 'var(--accent)'       : 'var(--text-secondary)',
            border:     isActive ? '1px solid var(--border-strong)' : '1px solid transparent',
            textDecoration: 'none', fontWeight: isActive ? '500' : '400',
          })}>
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Admin info + Logout */}
      <div className="p-4" style={{ borderTop: '1px solid var(--border)' }}>
        {admin && (
          <p className="text-xs mb-3 truncate" style={{ color: 'var(--text-muted)' }}>
            {admin.name}
          </p>
        )}
        <button onClick={handleLogout} style={{
          width: '100%', background: 'transparent',
          border: '1px solid var(--border)', color: 'var(--text-muted)',
          borderRadius: '8px', padding: '8px', fontSize: '13px',
          cursor: 'pointer', transition: 'all 0.15s',
        }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--danger-border)'; e.currentTarget.style.color = 'var(--danger)' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)';        e.currentTarget.style.color = 'var(--text-muted)' }}>
          Logout
        </button>
      </div>
    </aside>
  )
}
