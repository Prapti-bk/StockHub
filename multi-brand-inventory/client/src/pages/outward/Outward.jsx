import { useEffect, useState, useRef } from 'react'
import api from '../../api/axios'

const inputStyle = {
  background: 'var(--bg-base)',
  border: '1px solid var(--border)',
  color: 'var(--text-primary)',
  borderRadius: '8px',
  padding: '8px 14px',
  fontSize: '14px',
  outline: 'none',
  width: '100%',
  transition: 'border-color 0.15s',
}

const empty = { sku: '', quantity: '', salePrice: '', note: '' }

// Type badge — visually distinguishes manual vs order-based
function TypeBadge({ type, order }) {
  if (type === 'order') return (
    <span style={{
      background: 'var(--accent-muted)', color: 'var(--accent)',
      border: '1px solid var(--border-strong)',
      padding: '2px 8px', borderRadius: '999px', fontSize: '11px', fontWeight: 600,
      whiteSpace: 'nowrap',
    }}>
      🛒 Order
    </span>
  )
  return (
    <span style={{
      background: 'var(--warning-bg)', color: 'var(--warning)',
      border: '1px solid var(--warning-border)',
      padding: '2px 8px', borderRadius: '999px', fontSize: '11px', fontWeight: 600,
      whiteSpace: 'nowrap',
    }}>
      ✋ Manual
    </span>
  )
}

function ProductCard({ product }) {
  const inv       = product.inventory
  const qty       = inv?.quantity ?? 0
  const threshold = inv?.lowStockThreshold ?? 10
  return (
    <div style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)',
      borderRadius: '8px', padding: '10px 14px', fontSize: '13px',
      display: 'flex', flexWrap: 'wrap', gap: '12px',
    }}>
      <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{product.name}</span>
      <span style={{ color: 'var(--text-muted)' }}>{product.brand?.name}</span>
      <span style={{ color: 'var(--text-secondary)' }}>
        {product.category} · {product.color} · {product.size} · {product.printName}
      </span>
      <span style={{ color: 'var(--text-muted)' }}>
        Stock:{' '}
        <strong style={{ color: qty === 0 ? 'var(--danger)' : qty <= threshold ? 'var(--warning)' : 'var(--success)' }}>
          {qty}
        </strong>
      </span>
      <span style={{ color: 'var(--accent)', fontWeight: 600 }}>₹{product.price}</span>
    </div>
  )
}

export default function Outward() {
  const [entries, setEntries]          = useState([])
  const [typeFilter, setTypeFilter]    = useState('all')   // 'all' | 'manual' | 'order'
  const [form, setForm]                = useState(empty)
  const [resolvedProduct, setResolved] = useState(null)
  const [skuError, setSkuError]        = useState('')
  const [skuLoading, setSkuLoading]    = useState(false)
  const [error, setError]              = useState('')
  const skuTimer                       = useRef(null)

  const loadEntries = () => api.get('/outward').then(r => setEntries(r.data)).catch(() => {})
  useEffect(() => { loadEntries() }, [])

  const handleSkuChange = (val) => {
    setForm(f => ({ ...f, sku: val }))
    setResolved(null); setSkuError('')
    clearTimeout(skuTimer.current)
    if (!val.trim()) return
    skuTimer.current = setTimeout(async () => {
      setSkuLoading(true)
      try {
        const { data } = await api.get(`/products/sku/${val.trim()}`)
        setResolved(data)
        setForm(f => ({ ...f, salePrice: data.price }))
      } catch {
        setSkuError(`No product found with SKU "${val.trim()}"`)
      } finally { setSkuLoading(false) }
    }, 500)
  }

  const handleSubmit = async (e) => {
    e.preventDefault(); setError('')
    if (!resolvedProduct) { setError('Please enter a valid SKU first'); return }
    try {
      await api.post('/outward', {
        sku:       form.sku.trim(),
        quantity:  +form.quantity,
        salePrice: +form.salePrice,
        note:      form.note,
      })
      setForm(empty); setResolved(null); loadEntries()
    } catch (err) { setError(err.response?.data?.message || 'Error adding outward entry') }
  }

  const focusBorder = e => e.target.style.borderColor = 'var(--accent)'
  const blurBorder  = e => e.target.style.borderColor = 'var(--border)'

  // Stats
  const manualCount = entries.filter(e => e.type === 'manual').length
  const orderCount  = entries.filter(e => e.type === 'order').length
  const totalQty    = entries.reduce((s, e) => s + e.quantity, 0)

  // Filtered rows
  const rows = typeFilter === 'all' ? entries
    : entries.filter(e => e.type === typeFilter)

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>📤 Outward Stock</h2>

      {/* ── Manual Outward Form ── */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
            New Manual Outward Entry
          </h3>
          <span style={{
            background: 'var(--warning-bg)', color: 'var(--warning)',
            border: '1px solid var(--warning-border)',
            padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 600,
          }}>
            ✋ Manual — not linked to an order
          </span>
        </div>

        {error && (
          <div style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger)' }}
            className="text-sm px-4 py-3 rounded-lg mb-4">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* SKU */}
          <div className="flex flex-col gap-1" style={{ maxWidth: '320px' }}>
            <label className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>SKU Number *</label>
            <div className="flex gap-2 items-center">
              <input required type="text" placeholder="Enter 6-digit SKU"
                value={form.sku} onChange={e => handleSkuChange(e.target.value)}
                style={{ ...inputStyle, fontFamily: 'monospace', letterSpacing: '0.05em' }}
                onFocus={focusBorder} onBlur={blurBorder} />
              {skuLoading && (
                <span style={{ color: 'var(--text-muted)', fontSize: '12px', whiteSpace: 'nowrap' }}>Looking up…</span>
              )}
            </div>
            {skuError && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{skuError}</p>}
          </div>

          {resolvedProduct && <ProductCard product={resolvedProduct} />}

          {resolvedProduct && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { key: 'quantity',  label: 'Quantity *',       type: 'number', placeholder: 'e.g. 10',  min: '1' },
                { key: 'salePrice', label: 'Sale Price (₹) *', type: 'number', placeholder: 'e.g. 499', min: '0', step: '0.01' },
                { key: 'note',      label: 'Note',             type: 'text',   placeholder: 'Optional note' },
              ].map(({ key, label, type, placeholder, min, step }) => (
                <div key={key} className="flex flex-col gap-1">
                  <label className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</label>
                  <input
                    required={key !== 'note'} type={type} placeholder={placeholder}
                    min={min} step={step}
                    value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                    style={inputStyle} onFocus={focusBorder} onBlur={blurBorder}
                  />
                </div>
              ))}
            </div>
          )}

          {resolvedProduct && (
            <button type="submit"
              style={{ background: 'var(--warning)', color: '#111', border: 'none', fontWeight: 600 }}
              className="px-6 py-2 rounded-lg text-sm hover:opacity-80 transition-opacity">
              Confirm Outward
            </button>
          )}
        </form>
      </div>

      {/* ── Unified History ── */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl overflow-hidden">

        {/* Header + stats + filter */}
        <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ borderBottom: '1px solid var(--border)' }}>
          <div>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Complete Outward History
            </h3>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              {orderCount} order-based · {manualCount} manual · {totalQty} units total
            </p>
          </div>

          {/* Type filter tabs */}
          <div className="flex gap-2">
            {[
              { key: 'all',    label: 'All' },
              { key: 'order',  label: '🛒 Order-based' },
              { key: 'manual', label: '✋ Manual' },
            ].map(({ key, label }) => (
              <button key={key} onClick={() => setTypeFilter(key)} style={{
                padding: '5px 12px', borderRadius: '8px', fontSize: '12px', cursor: 'pointer',
                transition: 'all 0.15s',
                ...(typeFilter === key
                  ? { background: 'var(--accent-muted)', color: 'var(--accent)', border: '1px solid var(--border-strong)' }
                  : { background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border)' }
                ),
              }}>{label}</button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                {['Type', 'SKU', 'Product', 'Variant', 'Qty', 'Sale Price', 'Retailer / Note', 'By', 'Timestamp'].map(h => (
                  <th key={h} className="px-5 py-3 text-left whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(e => (
                <tr key={e.id}
                  style={{
                    borderBottom: '1px solid var(--border)',
                    // Subtle row tint by type
                    background: e.type === 'order' ? 'transparent' : 'transparent',
                  }}
                  onMouseEnter={ev => ev.currentTarget.style.background = 'var(--bg-hover)'}
                  onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}>

                  <td className="px-5 py-3">
                    <TypeBadge type={e.type} order={e.order} />
                  </td>
                  <td className="px-5 py-3 font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                    {e.product?.sku}
                  </td>
                  <td className="px-5 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>
                    {e.product?.name}
                  </td>
                  <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {e.product?.color} · {e.product?.size} · {e.product?.printName}
                  </td>
                  <td className="px-5 py-3 font-bold" style={{ color: 'var(--danger)' }}>
                    -{e.quantity}
                  </td>
                  <td className="px-5 py-3" style={{ color: 'var(--text-secondary)' }}>
                    ₹{e.salePrice}
                  </td>
                  <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-muted)', maxWidth: '180px' }}>
                    {e.type === 'order'
                      ? <span>
                          <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{e.order?.retailerName}</span>
                        </span>
                      : (e.note || '—')
                    }
                  </td>
                  <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {e.admin?.name}
                  </td>
                  <td className="px-5 py-3 text-xs whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
                    {new Date(e.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-6 py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                    {typeFilter !== 'all' ? `No ${typeFilter} outward entries yet.` : 'No outward entries yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {rows.length > 0 && (
          <div className="px-6 py-3" style={{ borderTop: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: '12px' }}>
            Showing {rows.length} entr{rows.length !== 1 ? 'ies' : 'y'}
          </div>
        )}
      </div>
    </div>
  )
}
