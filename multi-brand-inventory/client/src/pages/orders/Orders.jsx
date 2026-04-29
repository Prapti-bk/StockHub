import { useEffect, useState, useRef } from 'react'
import api from '../../api/axios'
import { exportToExcel } from '../../utils/exportExcel'

// ── Styles ────────────────────────────────────────────────────────────────
const inputStyle = {
  background: 'var(--bg-base)',
  border: '1px solid var(--border)',
  color: 'var(--text-primary)',
  borderRadius: '8px',
  padding: '8px 14px',
  fontSize: '14px',
  outline: 'none',
  transition: 'border-color 0.15s',
}

const focusBorder = e => e.target.style.borderColor = 'var(--accent)'
const blurBorder  = e => e.target.style.borderColor = 'var(--border)'

// ── Status config ─────────────────────────────────────────────────────────
const STATUS = {
  pending:    { label: 'Pending',    bg: 'var(--warning-bg)',  color: 'var(--warning)',  border: 'var(--warning-border)',  next: 'Approve'   },
  approved:   { label: 'Approved',   bg: 'var(--accent-muted)',color: 'var(--accent)',   border: 'var(--border-strong)',   next: 'Dispatch'  },
  dispatched: { label: 'Dispatched', bg: '#4a1d9633',          color: '#a78bfa',         border: '#6d28d9',                next: 'Delivered' },
  delivered:  { label: 'Delivered',  bg: 'var(--success-bg)',  color: 'var(--success)',  border: 'var(--success-border)',  next: null        },
}

function StatusBadge({ status }) {
  const s = STATUS[status] || STATUS.pending
  return (
    <span style={{
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
      padding: '2px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 600, whiteSpace: 'nowrap',
    }}>{s.label}</span>
  )
}

// ── Dispatch modal ────────────────────────────────────────────────────────
function DispatchModal({ order, onClose, onDone }) {
  const [lrNumber, setLr]           = useState('')
  const [transporterName, setTrans] = useState('')
  const [error, setError]           = useState('')
  const [loading, setLoading]       = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault(); setError('')
    if (!lrNumber.trim())       { setError('LR number is required'); return }
    if (!transporterName.trim()){ setError('Transporter name is required'); return }
    setLoading(true)
    try {
      await api.patch(`/orders/${order.id}/status`, {
        status: 'dispatched',
        lrNumber: lrNumber.trim(),
        transporterName: transporterName.trim(),
      })
      onDone()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to dispatch order')
    } finally { setLoading(false) }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#00000088',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50,
    }} onClick={onClose}>
      <div style={{
        background: 'var(--bg-card)', border: '1px solid var(--border-strong)',
        borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '420px',
      }} onClick={e => e.stopPropagation()}>

        <h3 className="text-base font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
          Dispatch Order
        </h3>
        <p className="text-xs mb-5" style={{ color: 'var(--text-muted)' }}>
          {order.retailerName} — ₹{order.totalAmount.toLocaleString()}
        </p>

        {error && (
          <div style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger)' }}
            className="text-xs px-3 py-2 rounded-lg mb-4">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              LR Number * <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(must be unique)</span>
            </label>
            <input required type="text" placeholder="e.g. LR-2024-00123"
              value={lrNumber} onChange={e => setLr(e.target.value)}
              style={{ ...inputStyle, width: '100%' }}
              onFocus={focusBorder} onBlur={blurBorder} />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Transporter Name *</label>
            <input required type="text" placeholder="e.g. Blue Dart, DTDC"
              value={transporterName} onChange={e => setTrans(e.target.value)}
              style={{ ...inputStyle, width: '100%' }}
              onFocus={focusBorder} onBlur={blurBorder} />
          </div>

          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={loading} style={{
              flex: 1, background: loading ? 'var(--accent-muted)' : 'var(--accent)',
              color: '#fff', border: 'none', borderRadius: '8px', padding: '9px',
              fontSize: '13px', fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
            }}>
              {loading ? 'Dispatching…' : 'Confirm Dispatch'}
            </button>
            <button type="button" onClick={onClose} style={{
              background: 'transparent', color: 'var(--text-secondary)',
              border: '1px solid var(--border)', borderRadius: '8px',
              padding: '9px 16px', fontSize: '13px', cursor: 'pointer',
            }}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Delivery date modal ───────────────────────────────────────────────────
function DeliveryModal({ order, onClose, onDone }) {
  // Default to today
  const todayStr = new Date().toISOString().slice(0, 10)
  const [deliveredAt, setDate] = useState(todayStr)
  const [error, setError]      = useState('')
  const [loading, setLoading]  = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault(); setError('')
    if (!deliveredAt) { setError('Please select a delivery date'); return }
    setLoading(true)
    try {
      await api.patch(`/orders/${order.id}/status`, {
        status:      'delivered',
        deliveredAt: new Date(deliveredAt).toISOString(),
      })
      onDone()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark as delivered')
    } finally { setLoading(false) }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#00000088',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50,
    }} onClick={onClose}>
      <div style={{
        background: 'var(--bg-card)', border: '1px solid var(--border-strong)',
        borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '380px',
      }} onClick={e => e.stopPropagation()}>

        <h3 className="text-base font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
          Mark as Delivered
        </h3>
        <p className="text-xs mb-5" style={{ color: 'var(--text-muted)' }}>
          {order.retailerName} — LR: <span style={{ fontFamily: 'monospace', color: 'var(--accent)' }}>{order.lrNumber}</span>
        </p>

        {error && (
          <div style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger)' }}
            className="text-xs px-3 py-2 rounded-lg mb-4">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Delivery Date *
            </label>
            <input
              required
              type="date"
              value={deliveredAt}
              max={todayStr}
              onChange={e => setDate(e.target.value)}
              style={{
                width: '100%',
                background: 'var(--bg-base)',
                border: '1px solid var(--border)',
                color: 'var(--text-primary)',
                borderRadius: '8px',
                padding: '9px 14px',
                fontSize: '14px',
                outline: 'none',
                colorScheme: 'dark',
                transition: 'border-color 0.15s',
              }}
              onFocus={e => e.target.style.borderColor = 'var(--success-border)'}
              onBlur={e  => e.target.style.borderColor = 'var(--border)'}
            />
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Defaults to today. You can backdate if needed.
            </p>
          </div>

          <div className="flex gap-2 pt-1">
            <button type="submit" disabled={loading} style={{
              flex: 1,
              background: loading ? 'var(--success-border)' : 'var(--success)',
              color: '#fff', border: 'none', borderRadius: '8px', padding: '9px',
              fontSize: '13px', fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'opacity 0.15s',
            }}>
              {loading ? 'Saving…' : 'Confirm Delivery'}
            </button>
            <button type="button" onClick={onClose} style={{
              background: 'transparent', color: 'var(--text-secondary)',
              border: '1px solid var(--border)', borderRadius: '8px',
              padding: '9px 16px', fontSize: '13px', cursor: 'pointer',
            }}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
function OrderDetail({ order }) {
  return (
    <tr>
      <td colSpan={9} style={{ background: 'var(--bg-elevated)', padding: '0' }}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)' }}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">

            {/* Items */}
            <div>
              <p className="font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>Order Items</p>
              <div className="space-y-1">
                {order.items?.map(item => (
                  <div key={item.id} className="flex justify-between gap-4">
                    <span style={{ color: 'var(--text-primary)' }}>
                      <span style={{ fontFamily: 'monospace', color: 'var(--text-muted)' }}>{item.product?.sku}</span>
                      {' '}{item.product?.name}
                      <span style={{ color: 'var(--text-muted)' }}> · {item.product?.color} · {item.product?.size}</span>
                    </span>
                    <span style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                      {item.quantity} × ₹{item.price}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery info */}
            <div>
              <p className="font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>Delivery Info</p>
              <p style={{ color: 'var(--text-muted)' }}>Address: {order.dropAddress}</p>
              <p style={{ color: 'var(--text-muted)' }}>Contact: {order.contactNumber}</p>
            </div>

            {/* Dispatch info — only shown when dispatched/delivered */}
            {(order.status === 'dispatched' || order.status === 'delivered') && (
              <div>
                <p className="font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>Shipment Info</p>
                <p style={{ color: 'var(--text-muted)' }}>
                  Transporter: <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{order.transporterName}</span>
                </p>
                <p style={{ color: 'var(--text-muted)' }}>
                  LR: <span style={{ fontFamily: 'monospace', color: 'var(--accent)', fontWeight: 600 }}>{order.lrNumber}</span>
                </p>
                {order.dispatchedAt && (
                  <p style={{ color: 'var(--text-muted)' }}>
                    Dispatched: {new Date(order.dispatchedAt).toLocaleString()}
                  </p>
                )}
                {order.deliveredAt && (
                  <p style={{ color: 'var(--success)' }}>
                    Delivered: {new Date(order.deliveredAt).toLocaleString()}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </td>
    </tr>
  )
}

// ── Main component ────────────────────────────────────────────────────────
const emptyItem = () => ({ sku: '', resolvedProduct: null, skuError: '', skuLoading: false, quantity: 1, price: '' })

export default function Orders() {
  const [orders, setOrders]             = useState([])
  const [retailerName, setRetailerName] = useState('')
  const [dropAddress, setDropAddress]   = useState('')
  const [contactNumber, setContact]     = useState('')
  const [contactError, setContactError] = useState('')
  const [items, setItems]               = useState([emptyItem()])
  const [error, setError]               = useState('')
  const [expandedId, setExpandedId]     = useState(null)
  const [dispatchOrder, setDispatch]    = useState(null)   // order being dispatched
  const [deliveryOrder, setDelivery]    = useState(null)   // order being marked delivered
  const [statusFilter, setStatusFilter] = useState('all')
  const skuTimers                       = useRef({})

  const loadOrders = () => api.get('/orders').then(r => setOrders(r.data)).catch(() => {})
  useEffect(() => { loadOrders() }, [])

  const handleExport = () => {
    if (!orders.length) return
    // Flatten: one row per order item (so each SKU/qty is visible)
    const exportData = []
    orders.forEach(o => {
      o.items?.forEach(item => {
        exportData.push({
          'Order Date':      new Date(o.date).toLocaleDateString(),
          'Retailer':        o.retailerName,
          'Contact':         o.contactNumber,
          'Drop Address':    o.dropAddress,
          'SKU':             item.product?.sku,
          'Product':         item.product?.name,
          'Color':           item.product?.color,
          'Size':            item.product?.size,
          'Print':           item.product?.printName,
          'Quantity':        item.quantity,
          'Price (₹)':       item.price,
          'Item Total (₹)':  item.quantity * item.price,
          'Order Total (₹)': o.totalAmount,
          'Status':          o.status,
          'LR Number':       o.lrNumber || '',
          'Transporter':     o.transporterName || '',
          'Dispatched At':   o.dispatchedAt ? new Date(o.dispatchedAt).toLocaleString() : '',
          'Delivered At':    o.deliveredAt  ? new Date(o.deliveredAt).toLocaleString()  : '',
        })
      })
    })
    exportToExcel('Orders_Dispatch', 'Orders', exportData)
  }

  // SKU lookup
  const handleSkuChange = (idx, val) => {
    setItems(prev => {
      const n = [...prev]; n[idx] = { ...n[idx], sku: val, resolvedProduct: null, skuError: '', price: '' }; return n
    })
    clearTimeout(skuTimers.current[idx])
    if (!val.trim()) return
    setItems(prev => { const n = [...prev]; n[idx] = { ...n[idx], skuLoading: true }; return n })
    skuTimers.current[idx] = setTimeout(async () => {
      try {
        const { data } = await api.get(`/products/sku/${val.trim()}`)
        setItems(prev => {
          const n = [...prev]
          n[idx] = { ...n[idx], resolvedProduct: data, price: data.price, skuLoading: false, skuError: '' }
          return n
        })
      } catch {
        setItems(prev => {
          const n = [...prev]; n[idx] = { ...n[idx], resolvedProduct: null, skuLoading: false, skuError: `SKU "${val.trim()}" not found` }; return n
        })
      }
    }, 500)
  }

  const updateItem = (idx, field, val) =>
    setItems(prev => { const n = [...prev]; n[idx] = { ...n[idx], [field]: val }; return n })
  const removeItem = (idx) => setItems(prev => prev.filter((_, i) => i !== idx))
  const addItem    = ()    => setItems(prev => [...prev, emptyItem()])

  const totalAmount = items.reduce((sum, i) => sum + (+i.price * +i.quantity), 0)

  const validateContact = (val) => {
    if (!val.trim()) return 'Contact number is required'
    if (!/^\d{10}$/.test(val.trim())) return 'Must be exactly 10 digits'
    return ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault(); setError('')
    const cErr = validateContact(contactNumber)
    if (cErr) { setContactError(cErr); return }
    if (items.find(i => !i.resolvedProduct)) {
      setError('One or more SKUs are invalid.'); return
    }
    try {
      await api.post('/orders', {
        retailerName: retailerName.trim(), dropAddress: dropAddress.trim(),
        contactNumber: contactNumber.trim(),
        products: items.map(i => ({ sku: i.sku.trim(), quantity: +i.quantity, price: +i.price })),
        totalAmount,
      })
      setRetailerName(''); setDropAddress(''); setContact(''); setItems([emptyItem()]); loadOrders()
    } catch (err) { setError(err.response?.data?.message || 'Error creating order') }
  }

  // Simple status advance (pending→approved, dispatched→delivered)
  const advanceStatus = async (order) => {
    const next = { pending: 'approved', dispatched: 'delivered' }[order.status]
    if (!next) return
    try { await api.patch(`/orders/${order.id}/status`, { status: next }); loadOrders() }
    catch (err) { alert(err.response?.data?.message || 'Error updating status') }
  }

  const filtered = statusFilter === 'all' ? orders : orders.filter(o => o.status === statusFilter)

  const counts = orders.reduce((acc, o) => { acc[o.status] = (acc[o.status] || 0) + 1; return acc }, {})

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Orders & Dispatch</h2>
        <button onClick={handleExport}
          style={{ background: 'var(--success-bg)', color: 'var(--success)', border: '1px solid var(--success-border)' }}
          className="px-4 py-2 rounded-lg text-xs font-medium hover:opacity-80 transition-opacity">
          Export Excel
        </button>
      </div>

      {/* ── Create Order Form ── */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl p-6">
        <h3 className="text-sm font-semibold mb-5" style={{ color: 'var(--text-secondary)' }}>Create New Order</h3>

        {error && (
          <div style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger)' }}
            className="text-sm px-4 py-3 rounded-lg mb-4">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Retailer / Shop Name *</label>
              <input required type="text" placeholder="e.g. Ravi Garments"
                value={retailerName} onChange={e => setRetailerName(e.target.value)}
                style={inputStyle} onFocus={focusBorder} onBlur={blurBorder} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Contact Number *</label>
              <input required type="text" placeholder="10-digit mobile"
                value={contactNumber}
                onChange={e => { setContact(e.target.value); setContactError(validateContact(e.target.value)) }}
                style={{ ...inputStyle, borderColor: contactError ? 'var(--danger-border)' : 'var(--border)' }}
                onFocus={focusBorder}
                onBlur={e => { blurBorder(e); setContactError(validateContact(e.target.value)) }} />
              {contactError && <p className="text-xs mt-0.5" style={{ color: 'var(--danger)' }}>{contactError}</p>}
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Drop Address *</label>
              <input required type="text" placeholder="Full delivery address"
                value={dropAddress} onChange={e => setDropAddress(e.target.value)}
                style={inputStyle} onFocus={focusBorder} onBlur={blurBorder} />
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
            <p className="text-xs font-medium mb-3" style={{ color: 'var(--text-muted)' }}>
              Products — enter SKU to auto-fill
            </p>
            <div className="space-y-3">
              {items.map((item, idx) => (
                <div key={idx} style={{
                  background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                  borderRadius: '10px', padding: '12px',
                }}>
                  <div className="flex flex-wrap gap-2 items-start">
                    <div className="flex flex-col gap-1" style={{ minWidth: '140px' }}>
                      <label className="text-xs" style={{ color: 'var(--text-muted)' }}>SKU *</label>
                      <div style={{ position: 'relative' }}>
                        <input required type="text" placeholder="6-digit SKU"
                          value={item.sku} onChange={e => handleSkuChange(idx, e.target.value)}
                          style={{ ...inputStyle, fontFamily: 'monospace', letterSpacing: '0.05em', width: '140px' }}
                          onFocus={focusBorder} onBlur={blurBorder} />
                        {item.skuLoading && (
                          <span style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', fontSize: '10px', color: 'var(--text-muted)' }}>…</span>
                        )}
                      </div>
                      {item.skuError && <p className="text-xs" style={{ color: 'var(--danger)' }}>{item.skuError}</p>}
                    </div>

                    {item.resolvedProduct && (
                      <div style={{
                        flex: 1, background: 'var(--bg-base)', border: '1px solid var(--border-strong)',
                        borderRadius: '8px', padding: '6px 12px', fontSize: '12px',
                        display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center',
                        alignSelf: 'flex-end', marginBottom: '2px',
                      }}>
                        <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{item.resolvedProduct.name}</span>
                        <span style={{ color: 'var(--text-muted)' }}>{item.resolvedProduct.brand?.name}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {item.resolvedProduct.color} · {item.resolvedProduct.size} · {item.resolvedProduct.printName}
                        </span>
                        <span style={{ color: 'var(--text-muted)' }}>
                          Stock: <strong style={{
                            color: (item.resolvedProduct.inventory?.quantity ?? 0) === 0 ? 'var(--danger)'
                              : (item.resolvedProduct.inventory?.quantity ?? 0) <= (item.resolvedProduct.inventory?.lowStockThreshold ?? 10) ? 'var(--warning)'
                              : 'var(--success)',
                          }}>{item.resolvedProduct.inventory?.quantity ?? 0}</strong>
                        </span>
                      </div>
                    )}

                    <div className="flex flex-col gap-1">
                      <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Qty *</label>
                      <input required type="number" min="1" placeholder="Qty"
                        value={item.quantity} onChange={e => updateItem(idx, 'quantity', e.target.value)}
                        style={{ ...inputStyle, width: '80px' }} onFocus={focusBorder} onBlur={blurBorder} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Price (₹) *</label>
                      <input required type="number" min="0" step="0.01" placeholder="Price"
                        value={item.price} onChange={e => updateItem(idx, 'price', e.target.value)}
                        style={{ ...inputStyle, width: '100px' }} onFocus={focusBorder} onBlur={blurBorder} />
                    </div>
                    {items.length > 1 && (
                      <button type="button" onClick={() => removeItem(idx)}
                        style={{ color: 'var(--danger)', alignSelf: 'flex-end', marginBottom: '2px', background: 'none', border: 'none', cursor: 'pointer' }}
                        className="text-sm hover:underline">Remove</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-4 mt-3">
              <button type="button" onClick={addItem}
                style={{ color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer' }}
                className="text-sm hover:underline">+ Add Product</button>
              <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                Total: ₹{totalAmount.toLocaleString()}
              </span>
            </div>
          </div>

          <button type="submit"
            style={{ background: 'var(--accent)', color: '#fff', border: 'none' }}
            className="px-6 py-2 rounded-lg text-sm font-medium hover:opacity-80 transition-opacity">
            Create Order
          </button>
        </form>
      </div>

      {/* ── Order History ── */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl overflow-hidden">
        <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ borderBottom: '1px solid var(--border)' }}>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>Order History</h3>

          {/* Status filter tabs */}
          <div className="flex gap-2 flex-wrap">
            {['all', 'pending', 'approved', 'dispatched', 'delivered'].map(s => (
              <button key={s} onClick={() => setStatusFilter(s)} style={{
                padding: '4px 12px', borderRadius: '8px', fontSize: '12px', cursor: 'pointer',
                transition: 'all 0.15s',
                ...(statusFilter === s
                  ? { background: 'var(--accent-muted)', color: 'var(--accent)', border: '1px solid var(--border-strong)' }
                  : { background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border)' }
                ),
              }}>
                {s === 'all' ? 'All' : STATUS[s]?.label}
                {s !== 'all' && counts[s] ? ` (${counts[s]})` : ''}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                {['', 'Retailer', 'Contact', 'Items', 'Total', 'Status', 'LR / Transporter', 'Date', 'Action'].map(h => (
                  <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(o => (
                <>
                  <tr key={o.id}
                    style={{ borderBottom: expandedId === o.id ? 'none' : '1px solid var(--border)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

                    {/* Expand toggle */}
                    <td className="px-4 py-3">
                      <button onClick={() => setExpandedId(expandedId === o.id ? null : o.id)}
                        style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px' }}>
                        {expandedId === o.id ? '▲' : '▼'}
                      </button>
                    </td>

                    <td className="px-4 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>
                      {o.retailerName}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {o.contactNumber}
                    </td>
                    <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                      {o.items?.length} item(s)
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                      ₹{o.totalAmount.toLocaleString()}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>

                    {/* LR + Transporter — only visible once dispatched */}
                    <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                      {o.lrNumber
                        ? <span>
                            <span style={{ fontFamily: 'monospace', color: 'var(--accent)', fontWeight: 600 }}>{o.lrNumber}</span>
                            <br />
                            <span style={{ color: 'var(--text-muted)' }}>{o.transporterName}</span>
                          </span>
                        : <span style={{ color: 'var(--border-strong)' }}>—</span>
                      }
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
                      {new Date(o.date).toLocaleDateString()}
                    </td>

                    {/* Action button */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      {o.status === 'pending' && (
                        <button onClick={() => advanceStatus(o)}
                          style={{ color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer' }}
                          className="text-xs hover:underline">Approve</button>
                      )}
                      {o.status === 'approved' && (
                        <button onClick={() => setDispatch(o)}
                          style={{
                            background: 'var(--accent-muted)', color: 'var(--accent)',
                            border: '1px solid var(--border-strong)', borderRadius: '6px',
                            padding: '3px 10px', fontSize: '11px', fontWeight: 600, cursor: 'pointer',
                          }}>
                          Dispatch
                        </button>
                      )}
                      {o.status === 'dispatched' && (
                        <button onClick={() => setDelivery(o)}
                          style={{ color: 'var(--success)', background: 'none', border: 'none', cursor: 'pointer' }}
                          className="text-xs hover:underline">Delivered</button>
                      )}
                    </td>
                  </tr>

                  {/* Expanded detail row */}
                  {expandedId === o.id && <OrderDetail key={`detail-${o.id}`} order={o} />}
                </>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="px-6 py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                  No {statusFilter !== 'all' ? statusFilter : ''} orders yet.
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dispatch modal */}
      {dispatchOrder && (
        <DispatchModal
          order={dispatchOrder}
          onClose={() => setDispatch(null)}
          onDone={() => { setDispatch(null); loadOrders() }}
        />
      )}

      {/* Delivery date modal */}
      {deliveryOrder && (
        <DeliveryModal
          order={deliveryOrder}
          onClose={() => setDelivery(null)}
          onDone={() => { setDelivery(null); loadOrders() }}
        />
      )}
    </div>
  )
}
