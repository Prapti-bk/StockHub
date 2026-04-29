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

export default function Brands() {
  const [brands, setBrands]   = useState([])
  const [form, setForm]       = useState({ name: '', description: '' })
  const [editing, setEditing] = useState(null)
  const [error, setError]     = useState('')

  const load = () => api.get('/brands').then(r => setBrands(r.data))
  useEffect(() => { load() }, [])

  const handleSubmit = async (e) => {
    e.preventDefault(); setError('')
    try {
      editing
        ? await api.put(`/brands/${editing}`, form)
        : await api.post('/brands', form)
      setEditing(null); setForm({ name: '', description: '' }); load()
    } catch (err) { setError(err.response?.data?.message || 'Error saving brand') }
  }

  const handleEdit   = (b) => { setEditing(b.id); setForm({ name: b.name, description: b.description }) }
  const handleDelete = async (id) => {
    if (!confirm('Delete this brand?')) return
    await api.delete(`/brands/${id}`); load()
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Brands</h2>

      {/* Form */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl p-6">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-secondary)' }}>
          {editing ? 'Edit Brand' : 'Add New Brand'}
        </h3>
        {error && (
          <p className="text-sm mb-3" style={{ color: 'var(--danger)' }}>{error}</p>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            required
            value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })}
            placeholder="Brand name"
            style={inputStyle}
            onFocus={e => e.target.style.borderColor = 'var(--accent)'}
            onBlur={e  => e.target.style.borderColor = 'var(--border)'}
          />
          <input
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            placeholder="Description (optional)"
            style={inputStyle}
            onFocus={e => e.target.style.borderColor = 'var(--accent)'}
            onBlur={e  => e.target.style.borderColor = 'var(--border)'}
          />
          <button
            type="submit"
            style={{ background: 'var(--accent)', color: '#fff', border: 'none' }}
            className="px-6 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-80"
          >
            {editing ? 'Update' : 'Add Brand'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => { setEditing(null); setForm({ name: '', description: '' }) }}
              style={{ background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
              className="px-4 py-2 rounded-lg text-sm hover:opacity-80"
            >
              Cancel
            </button>
          )}
        </form>
      </div>

      {/* Table */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} className="rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
              {['Name', 'Description', 'Created', 'Actions'].map(h => (
                <th key={h} className="px-6 py-3 text-left">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {brands.map(b => (
              <tr
                key={b.id}
                style={{ borderBottom: '1px solid var(--border)' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <td className="px-6 py-3 font-medium" style={{ color: 'var(--text-primary)' }}>{b.name}</td>
                <td className="px-6 py-3" style={{ color: 'var(--text-muted)' }}>{b.description || '—'}</td>
                <td className="px-6 py-3" style={{ color: 'var(--text-muted)' }}>{new Date(b.createdAt).toLocaleDateString()}</td>
                <td className="px-6 py-3 space-x-3">
                  <button onClick={() => handleEdit(b)} style={{ color: 'var(--accent)' }} className="hover:underline">Edit</button>
                  <button onClick={() => handleDelete(b.id)} style={{ color: 'var(--danger)' }} className="hover:underline">Delete</button>
                </td>
              </tr>
            ))}
            {brands.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                  No brands yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
