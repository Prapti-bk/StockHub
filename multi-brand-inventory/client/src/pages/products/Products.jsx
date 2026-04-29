import { useEffect, useState } from 'react'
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

const empty = {
  name: '', brandId: '', price: '',
  category: '', color: '', size: '', printName: '',
}

export default function Products() {
  const [products, setProducts] = useState([])
  const [brands, setBrands]     = useState([])
  const [form, setForm]         = useState(empty)
  const [editing, setEditing]   = useState(null)
  const [error, setError]       = useState('')

  const load = () => {
    api.get('/products').then(r => setProducts(r.data))
    api.get('/brands').then(r => setBrands(r.data))
  }
  useEffect(() => { load() }, [])

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const handleSubmit = async (e) => {
    e.preventDefault(); setError('')
    try {
      const payload = { ...form, price: +form.price }
      editing
        ? await api.put(`/products/${editing}`, payload)
        : await api.post('/products', payload)
      setEditing(null); setForm(empty); load()
    } catch (err) {
      setError(err.response?.data?.message || 'Error saving product')
    }
  }

  const handleEdit = (p) => {
    setEditing(p.id)
    setForm({
      name: p.name, brandId: p.brandId, price: p.price,
      category: p.category, color: p.color, size: p.size,
      printName: p.printName,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return
    try { await api.delete(`/products/${id}`); load() }
    catch (err) { alert(err.response?.data?.message || 'Error deleting product') }
  }

  const focusBorder = e => e.target.style.borderColor = 'var(--accent)'
  const blurBorder  = e => e.target.style.borderColor = 'var(--border)'

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Products</h2>

      {/* Form */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
            {editing ? 'Edit Product' : 'Add New Product'}
          </h3>
          {!editing && (
            <span className="text-xs px-3 py-1 rounded-full" style={{
              background: 'var(--accent-subtle)', color: 'var(--accent)', border: '1px solid var(--border-strong)',
            }}>
              Stock managed via Inward / Outward
            </span>
          )}
        </div>

        {error && (
          <div style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger)' }}
            className="text-sm px-4 py-3 rounded-lg mb-4">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { key: 'name',      label: 'Product Name *',  type: 'text',   placeholder: 'e.g. Classic Polo' },
            { key: 'color',     label: 'Color *',         type: 'text',   placeholder: 'e.g. Navy Blue' },
            { key: 'size',      label: 'Size *',          type: 'text',   placeholder: 'e.g. M, L, XL' },
            { key: 'printName', label: 'Print Name *',    type: 'text',   placeholder: 'e.g. Solid, Striped' },
            { key: 'price',     label: 'Price (₹) *',     type: 'number', placeholder: 'e.g. 499' },
            { key: 'category',  label: 'Category *',      type: 'text',   placeholder: 'e.g. Men, Women, Kids' },
          ].map(({ key, label, type, placeholder }) => (
            <div key={key} className="flex flex-col gap-1">
              <label className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</label>
              <input
                required type={type} placeholder={placeholder}
                value={form[key]} onChange={e => set(key, e.target.value)}
                style={inputStyle} onFocus={focusBorder} onBlur={blurBorder}
              />
            </div>
          ))}

          <div className="flex flex-col gap-1">
            <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Brand *</label>
            <select required value={form.brandId} onChange={e => set('brandId', e.target.value)}
              style={inputStyle} onFocus={focusBorder} onBlur={blurBorder}>
              <option value="" style={{ background: 'var(--bg-base)' }}>Select Brand</option>
              {brands.map(b => <option key={b.id} value={b.id} style={{ background: 'var(--bg-base)' }}>{b.name}</option>)}
            </select>
          </div>

          <div className="flex gap-2 items-end">
            <button type="submit"
              style={{ background: 'var(--accent)', color: '#fff', border: 'none' }}
              className="px-6 py-2 rounded-lg text-sm font-medium hover:opacity-80 transition-opacity">
              {editing ? 'Update' : 'Add Product'}
            </button>
            {editing && (
              <button type="button" onClick={() => { setEditing(null); setForm(empty) }}
                style={{ background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
                className="px-4 py-2 rounded-lg text-sm hover:opacity-80">Cancel</button>
            )}
          </div>
        </form>
      </div>

      {/* Table */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                {['SKU', 'Name', 'Brand', 'Category', 'Color', 'Size', 'Print', 'Price', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td className="px-4 py-3 font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{p.sku}</td>
                  <td className="px-4 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>{p.name}</td>
                  <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>{p.brand?.name}</td>
                  <td className="px-4 py-3">
                    <span style={{
                      background: 'var(--accent-muted)',
                      color: 'var(--accent)',
                      border: '1px solid var(--border-strong)',
                      padding: '2px 8px', borderRadius: '999px', fontSize: '11px', fontWeight: 600,
                    }}>{p.category}</span>
                  </td>
                  <td className="px-4 py-3" style={{ color: 'var(--text-secondary)' }}>{p.color}</td>
                  <td className="px-4 py-3" style={{ color: 'var(--text-secondary)' }}>{p.size}</td>
                  <td className="px-4 py-3" style={{ color: 'var(--text-secondary)' }}>{p.printName}</td>
                  <td className="px-4 py-3" style={{ color: 'var(--text-secondary)' }}>₹{p.price}</td>
                  <td className="px-4 py-3 space-x-3 whitespace-nowrap">
                    <button onClick={() => handleEdit(p)} style={{ color: 'var(--accent)' }} className="hover:underline">Edit</button>
                    <button onClick={() => handleDelete(p.id)} style={{ color: 'var(--danger)' }} className="hover:underline">Delete</button>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr><td colSpan={9} className="px-6 py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                  No products yet.
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        {products.length > 0 && (
          <div className="px-6 py-3" style={{ borderTop: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: '12px' }}>
            {products.length} product{products.length !== 1 ? 's' : ''} total
          </div>
        )}
      </div>
    </div>
  )
}
