import { useEffect, useState, useCallback } from 'react'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { Plus, AlertTriangle, ChevronRight, X } from 'lucide-react'
import LocationPicker from '../../components/LocationPicker'

const STATUS_CLS = {
  pending:     'bg-yellow-50 text-yellow-700 border border-yellow-200',
  in_progress: 'bg-blue-50   text-blue-700   border border-blue-200',
  completed:   'bg-green-50  text-green-700  border border-green-200',
  failed:      'bg-red-50    text-red-700    border border-red-200',
}

function Modal({ title, sub, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded shadow-xl border border-gray-200 w-full max-w-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-gray-50">
          <div>
            <p className="text-sm font-semibold text-gray-700">{title}</p>
            {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition"><X size={16} /></button>
        </div>
        <div className="p-5 max-h-[75vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  )
}

function CreateTaskModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', description: '', task_type: 'validation', total_items: 1, due_date: '' })
  const [location, setLocation] = useState({ address: '', lat: null, lng: null })
  const [assignedTo, setAssignedTo] = useState([])
  const [staff, setStaff] = useState([])
  const [staffLoading, setStaffLoading] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/users/')
      .then(r => setStaff(r.data.filter(u => !u.is_staff)))
      .catch(() => {})
      .finally(() => setStaffLoading(false))
  }, [])

  const toggleStaff = (id) => {
    setAssignedTo(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await api.post('/tasks/', {
        ...form,
        due_date: form.due_date || null,
        assigned_to: assignedTo,
        location: location.address,
        latitude: location.lat,
        longitude: location.lng,
      })
      onCreated()
      onClose()
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create task.')
    } finally {
      setLoading(false)
    }
  }

  const field = (label, el) => (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      {el}
    </div>
  )

  const inp = (props) => (
    <input
      {...props}
      className="w-full px-3 py-2 border border-gray-300 rounded text-sm text-gray-700 focus:outline-none focus:border-green-500"
    />
  )

  return (
    <Modal title="Create New Task" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {field('Task Name *', inp({ required: true, value: form.name, onChange: e => setForm({ ...form, name: e.target.value }), placeholder: 'e.g. Install tarpaulins on Block 3' }))}
        {field('Description', (
          <textarea
            rows={2}
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded text-sm text-gray-700 focus:outline-none focus:border-green-500 resize-none"
          />
        ))}
        <div className="grid grid-cols-2 gap-3">
          {field('Task Type', (
            <select
              value={form.task_type}
              onChange={e => setForm({ ...form, task_type: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm text-gray-700 focus:outline-none focus:border-green-500"
            >
              <option value="validation">Requires Proof Upload</option>
              <option value="non_validation">Manual Validation</option>
            </select>
          ))}
          {field('Total Items', inp({ type: 'number', min: 1, value: form.total_items, onChange: e => setForm({ ...form, total_items: parseInt(e.target.value) || 1 }) }))}
        </div>
        {field('Due Date / Time', inp({ type: 'datetime-local', value: form.due_date, onChange: e => setForm({ ...form, due_date: e.target.value }) }))}

        {/* loc picker */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Location</label>
          <LocationPicker value={location} onChange={setLocation} />
        </div>

        {/* staff assignment */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Assign Staff
            {assignedTo.length > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold text-white" style={{ backgroundColor: '#7a9e7e' }}>
                {assignedTo.length} selected
              </span>
            )}
          </label>
          <div className="border border-gray-200 rounded overflow-hidden">
            {staffLoading ? (
              <p className="text-xs text-gray-400 px-3 py-2">Loading staff…</p>
            ) : staff.length === 0 ? (
              <p className="text-xs text-gray-400 px-3 py-2">No staff accounts found.</p>
            ) : (
              <div className="max-h-36 overflow-y-auto divide-y divide-gray-100">
                {staff.map(u => {
                  const checked = assignedTo.includes(u.id)
                  return (
                    <label
                      key={u.id}
                      className={`flex items-center gap-3 px-3 py-2 cursor-pointer transition ${
                        checked ? 'bg-green-50' : 'hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleStaff(u.id)}
                        className="accent-green-600 w-3.5 h-3.5 flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-gray-700 truncate">{u.first_name} {u.last_name}</p>
                        <p className="text-[10px] text-gray-400 truncate">{u.email}</p>
                      </div>
                    </label>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded px-3 py-2">{error}</p>}
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onClose} className="flex-1 py-2 rounded border border-gray-300 text-xs text-gray-600 hover:bg-gray-50 transition">Cancel</button>
          <button type="submit" disabled={loading} className="flex-1 py-2 rounded text-xs text-white font-semibold transition hover:opacity-90 disabled:opacity-60" style={{ backgroundColor: '#7a9e7e' }}>
            {loading ? 'Creating…' : 'Create Task'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)

  const fetchTasks = useCallback(() => {
    setLoading(true)
    api.get('/tasks/').then(r => setTasks(r.data)).finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  const now = new Date()
  const isOverdue = t => t.due_date && new Date(t.due_date) < now && t.status !== 'completed'

  const counts = {
    total:       tasks.length,
    pending:     tasks.filter(t => t.status === 'pending').length,
    in_progress: tasks.filter(t => t.status === 'in_progress').length,
    completed:   tasks.filter(t => t.status === 'completed').length,
    overdue:     tasks.filter(isOverdue).length,
  }

  const activeTasks = tasks.filter(t => t.status === 'pending' || t.status === 'in_progress')

  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="space-y-4">
      {/* header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-sm font-semibold text-gray-700">Dashboard</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            {greeting}, {user?.first_name || 'Admin'} &mdash;{' '}
            {now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-white font-semibold rounded transition hover:opacity-90 shadow-sm"
          style={{ backgroundColor: '#7a9e7e' }}
        >
          <Plus size={13} />
          New Task
        </button>
      </div>

      {/* stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'TOTAL TASKS',  value: counts.total,       color: '#374151' },
          { label: 'PENDING',      value: counts.pending,     color: '#b45309' },
          { label: 'IN PROGRESS',  value: counts.in_progress, color: '#1d4ed8' },
          { label: 'COMPLETED',    value: counts.completed,   color: '#15803d' },
          { label: 'OVERDUE',      value: counts.overdue,     color: '#b91c1c' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white border border-gray-200 rounded p-3 sm:p-4">
            <p className="text-[10px] font-semibold text-gray-400 tracking-widest">{label}</p>
            <p className="text-2xl sm:text-3xl font-bold mt-1 sm:mt-1.5 tabular-nums" style={{ color }}>
              {loading ? '—' : value}
            </p>
          </div>
        ))}
      </div>

      {/* active tasks */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-200 bg-gray-50">
          <p className="text-[10px] font-semibold text-gray-500 tracking-widest uppercase">Active Tasks</p>
          <button
            onClick={() => navigate('/admin/validate')}
            className="flex items-center gap-1 text-xs font-medium transition hover:opacity-70"
            style={{ color: '#7a9e7e' }}
          >
            Validation Board <ChevronRight size={12} />
          </button>
        </div>
        <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              {['TASK NAME', 'ASSIGNED TO', 'PROGRESS', 'DUE DATE', 'STATUS'].map(h => (
                <th key={h} className="text-left text-[10px] font-semibold text-gray-500 tracking-wider px-4 py-2">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              [1, 2, 3].map(i => (
                <tr key={i}>
                  <td colSpan={5} className="px-4 py-3">
                    <div className="h-3 bg-gray-100 rounded animate-pulse w-2/3" />
                  </td>
                </tr>
              ))
            ) : activeTasks.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-xs text-gray-400">
                  No active tasks at this time.
                </td>
              </tr>
            ) : (
              activeTasks.map(task => {
                const prog = task.progress || { approved: 0, total: 1 }
                const pct = Math.round((prog.approved / prog.total) * 100)
                const overdue = isOverdue(task)
                return (
                  <tr
                    key={task.id}
                    className="hover:bg-gray-50 cursor-pointer transition"
                    onClick={() => navigate('/admin/validate')}
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm text-gray-700 font-medium">{task.name}</span>
                        {overdue && <AlertTriangle size={11} className="text-red-400 flex-shrink-0" />}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-gray-500">
                      {task.assigned_to?.map(u => `${u.first_name} ${u.last_name}`).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: '#7a9e7e' }} />
                        </div>
                        <span className="text-xs text-gray-500 tabular-nums">{pct}%</span>
                      </div>
                    </td>
                    <td className={`px-4 py-2.5 text-xs ${overdue ? 'text-red-500 font-semibold' : 'text-gray-500'}`}>
                      {task.due_date
                        ? new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                        : '—'}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${STATUS_CLS[task.status] || 'bg-gray-50 text-gray-500 border border-gray-200'}`}>
                        {task.status?.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
        </div>
      </div>

      {showCreate && <CreateTaskModal onClose={() => setShowCreate(false)} onCreated={fetchTasks} />}
    </div>
  )
}
