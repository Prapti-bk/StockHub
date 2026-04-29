import { useEffect, useState, useCallback } from 'react'
import api from '../../api/axios'
import { exportToExcel } from '../../utils/exportExcel'

const statusStyle = (status) => {
  if (status === 'Out of Stock') return { background: 'var(--danger-bg)',  color: 'var(--danger)',  border: '1px solid var(--danger-border)'  }
  if (status === 'Low Stock')    return { background: 'var(--warning-bg)', color: 'var(--warning)', border: '1px solid var(--warning-border)' }
  return                                { background: 'var(--success-bg)', color: 'var(--success)', border: '1px solid var(--success-border)' }
}

const StatCard = ({ label, value, color }) => (
  <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl p-5 flex flex-col gap-1">
    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</p>
    <p className="text-2xl font-bold" style={{ color }}>{value}</p>
  </div>
)

const filterColors = {
  'All':          { background: 'var(--accent-muted)', color: 'var(--accent)',   border: '1px solid var(--border-strong)'   },
  'In Stock':     { background: 'var(--success-bg)',   color: 'var(--success)',  border: '1px solid var(--success-border)'  },
  'Low Stock':    { background: 'var(--warning-bg)',   color: 'var(--warning)',  border: '1px solid var(--warning-border)'  },
  'Out of Stock': { background: 'var(--danger-bg)',    color: 'var(--danger)',   border: '1px solid var(--danger-border)'   },
}

export default function Inventory() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')
  const [filter, setFilter]   = useState('All')
  const [sortBy, setSortBy]   = useState('quantity')
  const [sortDir, setSortDir] = useState('asc')

  const fetchInventory = useCallback(() => {
    setLoading(true)
    api.get('/inventory')
      .then(r => { setData(r.data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const handleExport = () => {
    if (!rows.length) return
    const exportData = rows.map(p => ({
      SKU:          p.sku,
      'Product':    p.name,
      'Brand':      p.brand,
      'Category':   p.category,
      'Color':      p.color,
      'Size':       p.size,
      'Print':      p.printName,
      'Price (₹)':  p.price,
      'Quantity':   p.quantity,
      'Status':     p.status,
      'Last Updated': new Date(p.updatedAt).toLocaleString(),
    }))
    exportToExcel('Inventory', 'Inventory', exportData)
  }

  useEffect(() => {
    fetchInventory()
    const interval = setInterval(fetchInventory, 30000)
    return () => clearInterval(interval)
  }, [fetchInventory])

  if (loading && !data) return (
    <div className="flex items-center justify-center h-64">
      <p style={{ color: 'var(--text-muted)' }}>Loading inventory…</p>
    </div>
  )

  let rows = data?.inventory || []
  if (filter !== 'All') rows = rows.filter(p => p.status === filter)
  if (search.trim()) rows = rows.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku?.includes(search.trim()) ||
    p.color?.toLowerCase().includes(search.toLowerCase())
  )
  rows = [...rows].sort((a, b) => {
    const valA = sortBy === 'name' ? a.name.toLowerCase() : a.quantity
    const valB = sortBy === 'name' ? b.name.toLowerCase() : b.quantity
    if (valA < valB) return sortDir === 'asc' ? -1 : 1
    if (valA > valB) return sortDir === 'asc' ? 1 : -1
    return 0
  })

  const toggleSort = (col) => {
    if (sortBy === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortBy(col); setSortDir('asc') }
  }

  const SortIcon = ({ col }) => {
    if (sortBy !== col) return <span style={{ color: 'var(--text-muted)' }}> ↕</span>
    return <span style={{ color: 'var(--accent)' }}>{sortDir === 'asc' ? ' ↑' : ' ↓'}</span>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Inventory</h2>
        <div className="flex gap-2">
          <button onClick={handleExport}
            style={{ background: 'var(--success-bg)', color: 'var(--success)', border: '1px solid var(--success-border)' }}
            className="px-4 py-2 rounded-lg text-xs font-medium hover:opacity-80 transition-opacity">
            Export Excel
          </button>
          <button onClick={fetchInventory}
            style={{ background: 'var(--accent-muted)', color: 'var(--accent)', border: '1px solid var(--border-strong)' }}
            className="px-4 py-2 rounded-lg text-xs font-medium hover:opacity-80 transition-opacity">
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Products" value={data?.totalProducts ?? 0} color="var(--text-primary)" />
        <StatCard label="Total Stock"    value={data?.totalStock ?? 0}    color="var(--accent)" />
        <StatCard label="Low Stock"      value={data?.lowStock ?? 0}      color="var(--warning)" />
        <StatCard label="Out of Stock"   value={data?.outOfStock ?? 0}    color="var(--danger)" />
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
        className="rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <input type="text" placeholder="Search by name, SKU, or color…"
          value={search} onChange={e => setSearch(e.target.value)}
          style={{
            flex: 1, background: 'var(--bg-base)', border: '1px solid var(--border)',
            color: 'var(--text-primary)', borderRadius: '8px', padding: '8px 14px',
            fontSize: '14px', outline: 'none', transition: 'border-color 0.15s',
          }}
          onFocus={e => e.target.style.borderColor = 'var(--accent)'}
          onBlur={e  => e.target.style.borderColor = 'var(--border)'} />
        <div className="flex gap-2 flex-wrap">
          {['All', 'In Stock', 'Low Stock', 'Out of Stock'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: '8px 14px', borderRadius: '8px', fontSize: '13px', cursor: 'pointer', transition: 'all 0.15s',
              ...(filter === f ? filterColors[f] : { background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border)' }),
            }}>{f}</button>
          ))}
        </div>
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                <th className="px-5 py-3 text-left">SKU</th>
                <th className="px-5 py-3 text-left cursor-pointer select-none" onClick={() => toggleSort('name')}>
                  Product <SortIcon col="name" />
                </th>
                <th className="px-5 py-3 text-left">Brand</th>
                <th className="px-5 py-3 text-left">Category</th>
                <th className="px-5 py-3 text-left">Color · Size · Print</th>
                <th className="px-5 py-3 text-left cursor-pointer select-none" onClick={() => toggleSort('quantity')}>
                  Qty <SortIcon col="quantity" />
                </th>
                <th className="px-5 py-3 text-left">Status</th>
                <th className="px-5 py-3 text-left">Last Updated</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(p => (
                <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td className="px-5 py-3 font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{p.sku}</td>
                  <td className="px-5 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>{p.name}</td>
                  <td className="px-5 py-3 whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>{p.brand}</td>
                  <td className="px-5 py-3" style={{ color: 'var(--text-muted)' }}>{p.category}</td>
                  <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {p.color} · {p.size} · {p.printName}
                  </td>
                  <td className="px-5 py-3 font-bold" style={{
                    color: p.quantity === 0 ? 'var(--danger)' : p.quantity <= p.lowStockThreshold ? 'var(--warning)' : 'var(--success)',
                  }}>{p.quantity}</td>
                  <td className="px-5 py-3">
                    <span style={{ ...statusStyle(p.status), padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 600 }}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-xs whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
                    {new Date(p.updatedAt).toLocaleString()}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={8} className="px-6 py-10 text-center" style={{ color: 'var(--text-muted)' }}>
                  {search || filter !== 'All' ? 'No products match your search/filter.' : 'No products yet.'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        {rows.length > 0 && (
          <div className="px-6 py-3" style={{ borderTop: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: '12px' }}>
            Showing {rows.length} of {data?.totalProducts} products
          </div>
        )}
      </div>
    </div>
  )
}
