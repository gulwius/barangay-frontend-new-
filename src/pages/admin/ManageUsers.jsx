import { useEffect, useState } from 'react'
import api from '../../api/axios'
import { Search, Plus, X, Edit2, Save, CheckCircle, AlertCircle } from 'lucide-react'

const ROLE_CHOICES = [
  { value: '', label: 'Not set' },
  { value: 'barangay_captain', label: 'Barangay Captain' },
  { value: 'barangay_kagawad', label: 'Barangay Kagawad' },
  { value: 'barangay_secretary', label: 'Barangay Secretary' },
  { value: 'barangay_treasurer', label: 'Barangay Treasurer' },
  { value: 'lupong_tagapamayapa', label: 'Lupong Tagapamayapa Member' },
  { value: 'barangay_health_worker', label: 'Barangay Health Worker' },
  { value: 'barangay_tanod', label: 'Barangay Tanod' },
  { value: 'sk_chairperson', label: 'SK Chairperson' },
  { value: 'sk_kagawad', label: 'SK Kagawad' },
  { value: 'staff', label: 'Staff' },
]

function roleLabel(value) {
  return ROLE_CHOICES.find(r => r.value === value)?.label || value || '—'
}

function Row({ label, value }) {
  return (
    <div className="bg-gray-50 border border-gray-200 rounded px-3 py-2">
      <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-0.5">{label}</p>
      <p className="text-xs text-gray-700">{value || '—'}</p>
    </div>
  )
}

function UserDetailModal({ user, tasks, onClose, onUpdated }) {
  const assigned  = tasks.filter(t => t.assigned_to?.some(u => u.id === user.id)).length
  const completed = tasks.filter(t => t.status === 'completed' && t.assigned_to?.some(u => u.id === user.id)).length
  const joinDate  = user.date_joined
    ? new Date(user.date_joined).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : null

  const [editingRole,  setEditingRole]  = useState(false)
  const [roleInput,    setRoleInput]    = useState(user.barangay_role || '')
  const [displayRole,  setDisplayRole]  = useState(user.barangay_role || '')
  const [roleSaving,   setRoleSaving]   = useState(false)
  const [roleMsg,      setRoleMsg]      = useState(null)

  const saveRole = async () => {
    setRoleSaving(true)
    setRoleMsg(null)
    try {
      await api.patch(`/users/${user.id}/update/`, { barangay_role: roleInput })
      setDisplayRole(roleInput)
      setEditingRole(false)
      setRoleMsg({ type: 'success', text: 'Role updated.' })
      onUpdated()
    } catch {
      setRoleMsg({ type: 'error', text: 'Failed to update role.' })
    } finally {
      setRoleSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded shadow-xl border border-gray-200 w-full max-w-md flex flex-col" style={{ maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-gray-50 flex-shrink-0">
          <div>
            <p className="text-sm font-semibold text-gray-700">{user.first_name} {user.last_name}</p>
            <p className="text-xs text-gray-400 mt-0.5">{user.is_staff ? 'Administrator' : 'Staff Member'}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition"><X size={16} /></button>
        </div>
        <div className="p-5 space-y-3 overflow-y-auto flex-1">
          {/* task stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 border border-gray-200 rounded p-3 text-center">
              <p className="text-2xl font-bold" style={{ color: '#7a9e7e' }}>{assigned}</p>
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mt-0.5">Assigned</p>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded p-3 text-center">
              <p className="text-2xl font-bold text-gray-700">{completed}</p>
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mt-0.5">Completed</p>
            </div>
          </div>
          <Row label="Email"       value={user.email} />
          <Row label="ID Number"   value={user.id_number} />
          <Row label="Phone"       value={user.phone_number} />
          <Row label="System Role" value={user.is_staff ? 'Administrator' : 'Staff'} />

          {/* barangay role - editable by admin */}
          <div className="bg-gray-50 border border-gray-200 rounded px-3 py-2">
            <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-0.5">Barangay Role</p>
            {editingRole ? (
              <div className="flex items-center gap-1.5 mt-0.5">
                <select
                  value={roleInput}
                  onChange={e => setRoleInput(e.target.value)}
                  className="flex-1 text-xs text-gray-700 bg-white border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-green-500 min-w-0"
                  autoFocus
                >
                  {ROLE_CHOICES.map(r => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
                <button
                  onClick={saveRole}
                  disabled={roleSaving}
                  className="text-green-600 hover:text-green-700 transition disabled:opacity-50"
                >
                  <Save size={13} />
                </button>
                <button
                  onClick={() => { setEditingRole(false); setRoleInput(displayRole) }}
                  className="text-gray-400 hover:text-gray-600 transition"
                >
                  <X size={13} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-gray-700 truncate flex-1">
                  {displayRole
                    ? roleLabel(displayRole)
                    : <span className="text-gray-400 italic">Not set</span>}
                </p>
                <button
                  onClick={() => { setRoleInput(displayRole); setEditingRole(true); setRoleMsg(null) }}
                  className="text-gray-300 hover:text-green-500 transition flex-shrink-0"
                >
                  <Edit2 size={11} />
                </button>
              </div>
            )}
            {roleMsg && (
              <div className={`flex items-center gap-1.5 mt-1.5 text-[10px] ${roleMsg.type === 'success' ? 'text-green-600' : 'text-red-500'}`}>
                {roleMsg.type === 'success' ? <CheckCircle size={10} /> : <AlertCircle size={10} />}
                {roleMsg.text}
              </div>
            )}
          </div>

          {joinDate && <Row label="Account Created" value={joinDate} />}
        </div>
      </div>
    </div>
  )
}

function CreateUserModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', password: '', id_number: '', phone_number: '', barangay_role: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await api.post('/users/', form)
      onCreated()
      onClose()
    } catch (err) {
      setError(err.response?.data?.detail || JSON.stringify(err.response?.data) || 'Failed to create user.')
    } finally {
      setLoading(false)
    }
  }

  const cls = 'w-full px-3 py-2 border border-gray-300 rounded text-sm text-gray-700 focus:outline-none focus:border-green-500'

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded shadow-xl border border-gray-200 w-full max-w-md flex flex-col" style={{ maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-gray-50 flex-shrink-0">
          <div>
            <p className="text-sm font-semibold text-gray-700">Add Staff Member</p>
            <p className="text-xs text-gray-400 mt-0.5">Creates a standard staff account (not admin)</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition"><X size={16} /></button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-3 overflow-y-auto flex-1">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">First Name *</label>
              <input required value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} className={cls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Last Name *</label>
              <input required value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} className={cls} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Email Address *</label>
            <input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className={cls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Password *</label>
            <input required type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className={cls} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">ID Number</label>
              <input value={form.id_number} onChange={e => setForm({ ...form, id_number: e.target.value })} className={cls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
              <input value={form.phone_number} onChange={e => setForm({ ...form, phone_number: e.target.value })} className={cls} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Barangay Role</label>
            <select value={form.barangay_role} onChange={e => setForm({ ...form, barangay_role: e.target.value })} className={cls}>
              {ROLE_CHOICES.map(r => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
          {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded px-3 py-2">{error}</p>}
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className="flex-1 py-2 rounded border border-gray-300 text-xs text-gray-600 hover:bg-gray-50 transition">Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 py-2 rounded text-xs text-white font-semibold transition hover:opacity-90 disabled:opacity-60" style={{ backgroundColor: '#7a9e7e' }}>
              {loading ? 'Creating…' : 'Create Staff'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function ManageUsers() {
  const [users, setUsers] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [showCreate, setShowCreate] = useState(false)

  const fetchData = () => {
    setLoading(true)
    Promise.all([
      api.get('/users/').catch(() => ({ data: [] })),
      api.get('/tasks/'),
    ]).then(([u, t]) => {
      setUsers(u.data)
      setTasks(t.data)
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [])

  const filtered = users.filter(u => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      u.first_name?.toLowerCase().includes(q) ||
      u.last_name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.id_number?.toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-sm font-semibold text-gray-700">Manage Users</h1>
          <p className="text-xs text-gray-400 mt-0.5">View and manage all staff and administrator accounts</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-white font-semibold rounded transition hover:opacity-90 shadow-sm"
          style={{ backgroundColor: '#7a9e7e' }}
        >
          <Plus size={13} />
          Add Staff
        </button>
      </div>

      {/* search */}
      <div className="bg-white border border-gray-200 rounded px-4 py-2.5 flex items-center gap-3">
        <div className="flex items-center gap-2 flex-1 bg-gray-50 border border-gray-200 rounded px-3 py-1.5">
          <Search size={13} className="text-gray-400 flex-shrink-0" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, email, or ID number..."
            className="bg-transparent text-xs text-gray-600 outline-none w-full"
          />
          {search && <button onClick={() => setSearch('')} className="text-gray-300 hover:text-gray-500 transition"><X size={12} /></button>}
        </div>
        <span className="text-xs text-gray-400">{filtered.length} user{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* user table */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full min-w-[540px]">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              {['NAME', 'EMAIL', 'ID NUMBER', 'ROLE', 'ASSIGNED', 'COMPLETED'].map(h => (
                <th key={h} className="text-left text-[10px] font-semibold text-gray-500 tracking-wider px-4 py-2">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              [1, 2, 3].map(i => (
                <tr key={i}>
                  <td colSpan={6} className="px-4 py-3">
                    <div className="h-3 bg-gray-100 rounded animate-pulse w-1/2" />
                  </td>
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-xs text-gray-400">
                  {users.length === 0 ? 'No users found.' : 'No users match your search.'}
                </td>
              </tr>
            ) : (
              filtered.map(u => {
                const assigned  = tasks.filter(t => t.assigned_to?.some(a => a.id === u.id)).length
                const completed = tasks.filter(t => t.status === 'completed' && t.assigned_to?.some(a => a.id === u.id)).length
                return (
                  <tr key={u.id} className="hover:bg-gray-50 cursor-pointer transition" onClick={() => setSelected(u)}>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-6 h-6 rounded flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0"
                          style={{ backgroundColor: '#7a9e7e' }}
                        >
                          {u.first_name?.[0]}{u.last_name?.[0]}
                        </div>
                        <span className="text-sm text-gray-700 font-medium">{u.first_name} {u.last_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-gray-500">{u.email}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-500">{u.id_number || '—'}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-col gap-0.5">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold border self-start ${
                          u.is_staff
                            ? 'bg-purple-50 text-purple-700 border-purple-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}>
                          {u.is_staff ? 'ADMIN' : 'STAFF'}
                        </span>
                        {u.barangay_role && (
                          <span className="text-[10px] text-gray-500 truncate">{roleLabel(u.barangay_role)}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-sm text-gray-700 font-semibold tabular-nums">{assigned}</td>
                    <td className="px-4 py-2.5 text-sm font-semibold tabular-nums" style={{ color: '#7a9e7e' }}>{completed}</td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
        </div>
      </div>

      {selected && <UserDetailModal user={selected} tasks={tasks} onClose={() => setSelected(null)} onUpdated={fetchData} />}
      {showCreate && <CreateUserModal onClose={() => setShowCreate(false)} onCreated={fetchData} />}
    </div>
  )
}
