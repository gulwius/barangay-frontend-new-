import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Login from './pages/Login'
import PublicPage from './pages/Public'
import AdminLayout from './layouts/AdminLayout'
import StaffLayout from './layouts/StaffLayout'
import Dashboard from './pages/admin/Dashboard'
import Validate from './pages/admin/Validate'
import ReportHistory from './pages/admin/ReportHistory'
import ManageUsers from './pages/admin/ManageUsers'
import Profile from './pages/admin/Profile'
import StaffDashboard from './pages/staff/Dashboard'

/* rredirect kung ano man yung role ng user */
function SmartRedirect() {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={user.is_staff ? '/admin/dashboard' : '/staff/dashboard'} replace />
}

/* admin route */
function AdminRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (!user.is_staff) return <Navigate to="/staff/dashboard" replace />
  return children
}

/* staff route */
function StaffRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (user.is_staff) return <Navigate to="/admin/dashboard" replace />
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/public" element={<PublicPage />} />
          <Route path="/login" element={<Login />} />

          {/* admin routes */}
          <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="validate"  element={<Validate />} />
            <Route path="reports"   element={<ReportHistory />} />
            <Route path="users"     element={<ManageUsers />} />
            <Route path="profile"   element={<Profile />} />
          </Route>

          {/* staff routes */}
          <Route path="/staff" element={<StaffRoute><StaffLayout /></StaffRoute>}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<StaffDashboard />} />
            <Route path="profile"   element={<Profile />} />
          </Route>

          {/* catch-all */}
          <Route path="*" element={<SmartRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
