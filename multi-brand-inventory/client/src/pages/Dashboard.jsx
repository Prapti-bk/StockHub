import { useEffect, useState } from 'react'
import api from '../api/axios'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

const StatCard = ({ label, value, icon }) => (
  <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
    className="rounded-xl p-6">
    <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{icon} {label}</p>
    <p className="text-3xl font-bold mt-2" style={{ color: 'var(--text-primary)' }}>{value}</p>
  </div>
)

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) return (
    <div style={{
      background: 'var(--bg-elevated)',
      border: '1px solid var(--border-strong)',
      color: 'var(--text-primary)',
    }} className="px-4 py-2 rounded-lg text-sm">
      <p>{label}: <strong>{payload[0].value}</strong></p>
    </div>
  )
  return null
}

export default function Dashboard() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard')
      .then(r => { setData(r.data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Loading dashboard...</p>
  if (!data)   return <p style={{ color: 'var(--danger)' }}>Failed to load dashboard. Please refresh.</p>

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Dashboard</h2>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard icon="" label="Total Products"    value={data.totalProducts} />
        <StatCard icon="" label="Total Stock Value" value={`₹${data.totalStockValue.toLocaleString()}`} />
        <StatCard icon="" label="Low Stock Alerts"  value={data.lowStockProducts.length} />
      </div>

      {/* Brand-wise Chart */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl p-6">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-secondary)' }}>
          Brand-wise Stock Distribution
        </h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={data.brandWiseStock}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" />
            <XAxis dataKey="brand" tick={{ fill: '#4b5a72', fontSize: 12 }} />
            <YAxis tick={{ fill: '#4b5a72', fontSize: 12 }} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="stock" fill="#3b82f6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl p-6">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-secondary)' }}>Low Stock Alerts</h3>
          {data.lowStockProducts.length === 0
            ? <p className="text-sm" style={{ color: 'var(--text-muted)' }}>All products well stocked.</p>
            : <table className="w-full text-sm">
                <thead>
                  <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                    <th className="pb-2 text-left">Product</th>
                    <th className="pb-2 text-left">Qty</th>
                    <th className="pb-2 text-left">Restock</th>
                  </tr>
                </thead>
                <tbody>
                  {data.lowStockProducts.map(p => (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td className="py-2" style={{ color: 'var(--text-primary)' }}>{p.name}</td>
                      <td className="py-2 font-bold" style={{ color: 'var(--danger)' }}>{p.quantity}</td>
                      <td className="py-2" style={{ color: 'var(--text-secondary)' }}>{p.restockSuggestion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
          }
        </div>

        {/* Top Selling */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl p-6">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-secondary)' }}>Top Selling Products</h3>
          {data.topSelling.length === 0
            ? <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No orders yet.</p>
            : <table className="w-full text-sm">
                <thead>
                  <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                    <th className="pb-2 text-left">Product</th>
                    <th className="pb-2 text-left">Units Sold</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topSelling.map((p, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td className="py-2" style={{ color: 'var(--text-primary)' }}>{p.name}</td>
                      <td className="py-2 font-bold" style={{ color: 'var(--accent)' }}>{p.totalSold}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
          }
        </div>
      </div>

      {/* Recent Orders */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl p-6">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-secondary)' }}>Recent Orders</h3>
        {data.recentOrders.length === 0
          ? <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No orders yet.</p>
          : <table className="w-full text-sm">
              <thead>
                <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                  <th className="pb-2 text-left">Retailer</th>
                  <th className="pb-2 text-left">Amount</th>
                  <th className="pb-2 text-left">Status</th>
                  <th className="pb-2 text-left">Date</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map(o => (
                  <tr key={o.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td className="py-2" style={{ color: 'var(--text-primary)' }}>{o.retailerName}</td>
                    <td className="py-2" style={{ color: 'var(--text-secondary)' }}>₹{o.totalAmount.toLocaleString()}</td>
                    <td className="py-2">
                      <span style={
                        o.status === 'completed'
                          ? { background: 'var(--success-bg)', color: 'var(--success)', border: '1px solid var(--success-border)' }
                          : { background: 'var(--warning-bg)', color: 'var(--warning)', border: '1px solid var(--warning-border)' }
                      } className="px-2 py-0.5 rounded-full text-xs font-medium">
                        {o.status}
                      </span>
                    </td>
                    <td className="py-2" style={{ color: 'var(--text-muted)' }}>{new Date(o.date).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
        }
      </div>
    </div>
  )
}
