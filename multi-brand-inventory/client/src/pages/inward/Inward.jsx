import { useEffect, useState, useRef } from 'react'
import api from '../../api/axios'
import { exportToExcel } from '../../utils/exportExcel'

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

const empty = { sku: '', quantity: '', costPrice: '', supplierName: '', note: '' }

function ProductCard({ product }) {
  const inv = product.inventory
  const qty = inv?.quantity ?? 0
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
        Stock: <strong style={{ color: qty === 0 ? 'var(--danger)' : qty <= threshold ? 'var(--warning)' : 'var(--success)' }}>
          {qty}
        </strong>
      </span>
      <span style={{ color: 'var(--accent)', fontWeight: 600 }}>₹{product.price}</span>
    </div>
  )
}

export default function Inward() {
  const [entries, setEntries]         = useState([])
  const [form, setForm]               = useState(empty)
  const [resolvedProduct, setResolved] = useState(null)
  const [skuError, setSkuError]       = useState('')
  const [skuLoading, setSkuLoading]   = useState(false)
  const [error, setError]             = useState('')
  const skuTimer                      = useRef(null)

  const loadEntries = () => api.get('/inward').then(r => setEntries(r.data)).catch(() => {})
  useEffect(() => { loadEntries() }, [])

  const handleExport = () => {
    if (!entries.length) return
    const exportData = entries.map(e => ({
      SKU:            e.product?.sku,
      'Product':      e.product?.name,
      'Category':     e.product?.category,
      'Color':        e.product?.color,
      'Size':         e.product?.size,
      'Print':        e.product?.printName,
      'Quantity':     e.quantity,
      'Cost Price (₹)': e.costPrice,
      'Supplier':     e.supplierName,
      'Entered By':   e.admin?.name,
      'Note':         e.note || '',
      'Timestamp':    new Date(e.createdAt).toLocaleString(),
    }))
    exportToExcel('Inward_History', 'Inward', exportData)
  }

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
      } catch {
        setSkuError(`No product found with SKU "${val.trim()}"`)
      } finally { setSkuLoading(false) }
    }, 500)
  }

  const handleSubmit = async (e) => {
    e.preventDefault(); setError('')
    if (!resolvedProduct) { setError('Please enter a valid SKU first'); return }
    try {
      await api.post('/inward', {
        sku:          form.sku.trim(),
        quantity:     +form.quantity,
        costPrice:    +form.costPrice,
        supplierName: form.supplierName,
        note:         form.note,
      })
      setForm(empty); setResolved(null); loadEntries()
    } catch (err) { setError(err.response?.data?.message || 'Error adding entry') }
  }

  const focusBorder = e => e.target.style.borderColor = 'var(--accent)'
  const blurBorder  = e => e.target.style.borderColor = 'var(--border)'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Inward Stock</h2>
        <button onClick={handleExport}
          style={{ background: 'var(--success-bg)', color: 'var(--success)', border: '1px solid var(--success-border)' }}
          className="px-4 py-2 rounded-lg text-xs font-medium hover:opacity-80 transition-opacity">
          Export Excel
        </button>
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl p-6">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-secondary)' }}>New Inward Entry</h3>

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
              {skuLoading && <span style={{ color: 'var(--text-muted)', fontSize: '12px', whiteSpace: 'nowrap' }}>Looking up…</span>}
            </div>
            {skuError && <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>{skuError}</p>}
          </div>

          {resolvedProduct && <ProductCard product={resolvedProduct} />}

          {resolvedProduct && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { key: 'quantity',     label: 'Quantity *',       type: 'number', placeholder: 'e.g. 50',          min: '1' },
                { key: 'costPrice',    label: 'Cost Price (₹) *', type: 'number', placeholder: 'e.g. 250',         min: '0', step: '0.01' },
                { key: 'supplierName', label: 'Supplier Name *',  type: 'text',   placeholder: 'e.g. Ravi Textiles' },
                { key: 'note',         label: 'Note',             type: 'text',   placeholder: 'Optional note' },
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
              style={{ background: 'var(--accent)', color: '#fff', border: 'none' }}
              className="px-6 py-2 rounded-lg text-sm font-medium hover:opacity-80 transition-opacity">
              Confirm Inward
            </button>
          )}
        </form>
      </div>

      {/* History */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl overflow-hidden">
        <div className="px-6 py-4" style={{ borderBottom: '1px solid var(--border)' }}>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>Inward History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                {['SKU', 'Product', 'Variant', 'Qty', 'Cost Price', 'Supplier', 'By', 'Note', 'Timestamp'].map(h => (
                  <th key={h} className="px-5 py-3 text-left whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entries.map(e => (
                <tr key={e.id} style={{ borderBottom: '1px solid var(--border)' }}
                  onMouseEnter={ev => ev.currentTarget.style.background = 'var(--bg-hover)'}
                  onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}>
                  <td className="px-5 py-3 font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{e.product?.sku}</td>
                  <td className="px-5 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>{e.product?.name}</td>
                  <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {e.product?.color} · {e.product?.size} · {e.product?.printName}
                  </td>
                  <td className="px-5 py-3 font-bold" style={{ color: 'var(--success)' }}>+{e.quantity}</td>
                  <td className="px-5 py-3" style={{ color: 'var(--text-secondary)' }}>₹{e.costPrice}</td>
                  <td className="px-5 py-3" style={{ color: 'var(--text-muted)' }}>{e.supplierName}</td>
                  <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>{e.admin?.name}</td>
                  <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>{e.note || '—'}</td>
                  <td className="px-5 py-3 text-xs whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
                    {new Date(e.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
              {entries.length === 0 && (
                <tr><td colSpan={9} className="px-6 py-8 text-center" style={{ color: 'var(--text-muted)' }}>No inward entries yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
