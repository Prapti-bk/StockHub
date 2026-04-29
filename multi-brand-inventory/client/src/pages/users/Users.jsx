import { useEffect, useState } from 'react'
import api from '../../api/axios'

const STATUS_STYLE = {
  pending:  { background: 'var(--warning-bg)',  color: 'var(--warning)',  border: '1px solid var(--warning-border)'  },
  approved: { background: 'var(--success-bg)',  color: 'var(--success)',  border: '1px solid var(--success-border)'  },
  rejected: { background: 'var(--danger-bg)',   color: 'var(--danger)',   border: '1px solid var(--danger-border)'   },
}

export default function Users() {
  const [users, setUsers]   = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')   // 'all' | 'pending' | 'approved' | 'rejected'

  const load = () => {
    setLoading(true)
    api.get('/users').then(r => { setUsers(r.data); setLoading(false) }).catch(() => setLoading(false))
  }
  useEffect(() => { load() }, [])

  const approve = async (id) => { await api.patch(`/users/${id}/approve`); load() }
  const reject  = async (id) => { await api.patch(`/users/${id}/reject`);  load() }
  const remove  = async (id) => {
    if (!confirm('Permanently delete this user?')) return
    await api.delete(`/users/${id}`); load()
  }

  const pendingCount  = users.filter(u => u.status === 'pending').length
  const approvedCount = users.filter(u => u.status === 'approved').length
  const rejectedCount = users.filter(u => u.status === 'rejected').length

  const rows = filter === 'all' ? users : users.filter(u => u.status === filter)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>User Management</h2>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Super Admin only</p>
        </div>
        {pendingCount > 0 && (
          <span style={{
            background: 'var(--warning-bg)', color: 'var(--warning)',
            border: '1px solid var(--warning-border)',
            padding: '4px 12px', borderRadius: '999px', fontSize: '12px', fontWeight: 600,
          }}>
            {pendingCount} pending approval
          </span>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Pending',  value: pendingCount,  color: 'var(--warning)', key: 'pending'  },
          { label: 'Approved', value: approvedCount, color: 'var(--success)', key: 'approved' },
          { label: 'Rejected', value: rejectedCount, color: 'var(--danger)',  key: 'rejected' },
        ].map(({ label, value, color, key }) => (
          <button key={key} onClick={() => setFilter(f => f === key ? 'all' : key)}
            style={{
              background: filter === key ? 'var(--bg-elevated)' : 'var(--bg-card)',
              border: `1px solid ${filter === key ? color : 'var(--border)'}`,
              borderRadius: '12px', padding: '16px', textAlign: 'left', cursor: 'pointer',
              transition: 'all 0.15s',
            }}>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</p>
            <p className="text-2xl font-bold mt-1" style={{ color }}>{value}</p>
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border)' }}>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
            {filter === 'all' ? 'All Users' : `${filter.charAt(0).toUpperCase() + filter.slice(1)} Users`}
          </h3>
          {filter !== 'all' && (
            <button onClick={() => setFilter('all')}
              style={{ color: 'var(--accent)', fontSize: '12px', background: 'none', border: 'none', cursor: 'pointer' }}>
              Show all
            </button>
          )}
        </div>

        {loading ? (
          <p className="px-6 py-8 text-center" style={{ color: 'var(--text-muted)' }}>Loading…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                  {['Name', 'Email', 'Status', 'Requested', 'Actions'].map(h => (
                    <th key={h} className="px-6 py-3 text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(u => (
                  <tr key={u.id} style={{ borderBottom: '1px solid var(--border)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <td className="px-6 py-3 font-medium" style={{ color: 'var(--text-primary)' }}>{u.name}</td>
                    <td className="px-6 py-3" style={{ color: 'var(--text-muted)' }}>{u.email}</td>
                    <td className="px-6 py-3">
                      <span style={{
                        ...STATUS_STYLE[u.status],
                        padding: '2px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 600,
                      }}>
                        {u.status}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-xs whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex gap-3 items-center">
                        {u.status !== 'approved' && (
                          <button onClick={() => approve(u.id)}
                            style={{ color: 'var(--success)', fontSize: '12px', background: 'none', border: 'none', cursor: 'pointer' }}
                            className="hover:underline">
                            Approve
                          </button>
                        )}
                        {u.status !== 'rejected' && (
                          <button onClick={() => reject(u.id)}
                            style={{ color: 'var(--warning)', fontSize: '12px', background: 'none', border: 'none', cursor: 'pointer' }}
                            className="hover:underline">
                            Reject
                          </button>
                        )}
                        <button onClick={() => remove(u.id)}
                          style={{ color: 'var(--danger)', fontSize: '12px', background: 'none', border: 'none', cursor: 'pointer' }}
                          className="hover:underline">
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td colSpan={5} className="px-6 py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                    No {filter !== 'all' ? filter : ''} users found.
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
