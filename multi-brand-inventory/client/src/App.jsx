import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Brands from './pages/brands/Brands'
import Products from './pages/products/Products'
import Inward from './pages/inward/Inward'
import Outward from './pages/outward/Outward'
import Orders from './pages/orders/Orders'
import Inventory from './pages/inventory/Inventory'
import Users from './pages/users/Users'

// Shows a blank screen while the silent refresh is in flight
function AppRoutes() {
  const { admin, loading } = useAuth()

  if (loading) return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg-base)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Loading…</p>
    </div>
  )

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Public — redirect to dashboard if already logged in */}
      <Route path="/login" element={
        admin ? <Navigate to="/dashboard" replace /> : <Login />
      } />

      {/* Protected layout */}
      <Route path="/" element={
        admin ? <Layout /> : <Navigate to="/login" replace />
      }>
        <Route path="dashboard"  element={<Dashboard />} />
        <Route path="brands"     element={<Brands />} />
        <Route path="products"   element={<Products />} />
        <Route path="inventory"  element={<Inventory />} />
        <Route path="inward"     element={<Inward />} />
        <Route path="outward"    element={<Outward />} />
        <Route path="orders"     element={<Orders />} />

        {/* Super Admin only */}
        <Route path="users" element={
          admin?.role === 'SUPER_ADMIN'
            ? <Users />
            : <Navigate to="/dashboard" replace />
        } />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
