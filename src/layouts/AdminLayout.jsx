import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import useClock from '../hooks/useClock'
import { usePushNotifications } from '../hooks/usePushNotifications'
import {
  LayoutDashboard, CheckSquare, History, Users,
  UserCircle, LogOut, ShieldCheck, Menu, X, Bell, BellOff,
} from 'lucide-react'

const NAV = [
  { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/validate',  icon: CheckSquare,      label: 'Validate Tasks' },
  { to: '/admin/reports',   icon: History,           label: 'Report History' },
  { to: '/admin/users',     icon: Users,             label: 'Manage Users' },
  { to: '/admin/profile',   icon: UserCircle,        label: 'My Profile' },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const clock = useClock()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const initials = `${user?.first_name?.[0] || ''}${user?.last_name?.[0] || ''}`
  const handleLogout = () => { logout(); navigate('/login') }
  const { permission, supported, requestPermission } = usePushNotifications()

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: '#eef0ee' }}>

      {/* overlay mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* sidebar*/}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 flex flex-col select-none
          lg:static lg:z-auto lg:w-56 lg:flex-shrink-0
          transition-transform duration-200
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        style={{ backgroundColor: '#1a2b1c' }}
      >
        {/* bg */}
        <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: '#263a28' }}>
          <div className="flex items-center gap-2.5">
            <div
              className="w-7 h-7 rounded flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: '#7a9e7e' }}
            >
              <ShieldCheck size={14} className="text-white" />
            </div>
            <div className="leading-tight">
              <p className="text-white text-xs font-semibold tracking-wider">BARANGAY</p>
              <p className="text-[9px] tracking-widest" style={{ color: '#7a9e7e' }}>MONITORING SYSTEM</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-gray-500 hover:text-white transition p-1"
          >
            <X size={16} />
          </button>
        </div>

        {/* nav */}
        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
          <p
            className="text-[9px] font-semibold px-2 mb-2 tracking-widest uppercase"
            style={{ color: '#3d5440' }}
          >
            Navigation
          </p>
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-2.5 py-2.5 lg:py-2 text-xs rounded transition-all ${
                  isActive
                    ? 'text-white font-medium'
                    : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                }`
              }
              style={({ isActive }) =>
                isActive
                  ? {
                      backgroundColor: 'rgba(122,158,126,0.18)',
                      borderLeft: '2px solid #7a9e7e',
                      paddingLeft: '8px',
                    }
                  : {}
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={14} style={isActive ? { color: '#9cb89f' } : {}} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* user+logout */}
        <div className="border-t p-2" style={{ borderColor: '#263a28' }}>
          <div className="flex items-center gap-2 px-2 py-1.5 mb-1">
            <div className="flex-shrink-0">
              {user?.profile_photo_url ? (
                <img
                  src={user.profile_photo_url}
                  alt="avatar"
                  className="w-8 h-8 rounded-full object-cover border border-white/10"
                  onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex' }}
                />
              ) : null}
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[10px] font-semibold"
                style={{ backgroundColor: '#4a6b4e', display: user?.profile_photo_url ? 'none' : 'flex' }}
              >
                {initials}
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-white text-[11px] font-medium truncate leading-tight">
                {user?.first_name} {user?.last_name}
              </p>
              <p className="text-[9px] leading-tight" style={{ color: '#7a9e7e' }}>
                {user?.barangay_role
                  ? user.barangay_role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
                  : user?.is_staff ? 'Administrator' : 'Staff'}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-gray-500 hover:text-red-400 hover:bg-red-950/20 rounded transition"
          >
            <LogOut size={12} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* main */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* topbar */}
        <header className="h-10 flex-shrink-0 bg-white border-b border-gray-200 flex items-center justify-between px-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-gray-400 hover:text-gray-600 transition p-1 -ml-1"
            >
              <Menu size={18} />
            </button>
            <span className="text-[10px] font-semibold text-gray-400 tracking-widest hidden sm:inline">
              BARANGAY TASK MONITORING SYSTEM
            </span>
            <span className="text-[10px] font-semibold text-gray-400 tracking-wider sm:hidden">
              BTMS
            </span>
          </div>
          <div className="flex items-center gap-2">
            {supported && (
              <button
                onClick={requestPermission}
                title={permission === 'granted' ? 'Notifications enabled' : 'Enable notifications'}
                className={`p-1.5 rounded transition ${
                  permission === 'granted'
                    ? 'text-blue-500 hover:bg-blue-50'
                    : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                }`}
              >
                {permission === 'granted' ? <Bell size={15} /> : <BellOff size={15} />}
              </button>
            )}
            <span className="text-[11px] text-gray-400">{clock}</span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-3 sm:p-5">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
