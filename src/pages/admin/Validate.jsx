import { useEffect, useState, useCallback } from 'react'
import api from '../../api/axios'
import { Search, Plus, X, AlertTriangle, Clock, CheckCircle, XCircle, Image } from 'lucide-react'
import LocationPicker from '../../components/LocationPicker'

const STATUS_CLS = {
  pending:     'bg-yellow-50 text-yellow-700 border border-yellow-200',
  in_progress: 'bg-blue-50   text-blue-700   border border-blue-200',
  completed:   'bg-green-50  text-green-700  border border-green-200',
  failed:      'bg-red-50    text-red-700    border border-red-200',
}

function getUrgency(task) {
  if (!task.due_date) return 'none'
  const diff = new Date(task.due_date) - new Date()
  if (diff < 0)         return 'overdue'
  if (diff < 86400000)  return 'high'
  if (diff < 259200000) return 'medium'
  return 'low'
}

const URGENCY_CLS = {
  overdue: 'bg-red-50 text-red-700 border border-red-200',
  high:    'bg-orange-50 text-orange-700 border border-orange-200',
  medium:  'bg-yellow-50 text-yellow-700 border border-yellow-200',
  low:     'bg-gray-50 text-gray-500 border border-gray-200',
  none:    '',
}
const URGENCY_LABEL = { overdue: 'OVERDUE', high: 'HIGH', medium: 'MEDIUM', low: 'LOW', none: '' }

/* ── Shared Modal shell ───────────────────────────────────────────── */
function ModalShell({ title, sub, onClose, wide, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className={`bg-white rounded shadow-xl border border-gray-200 w-full flex flex-col ${wide ? 'max-w-2xl' : 'max-w-xl'}`}
        style={{ maxHeight: '90vh' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-gray-50 flex-shrink-0">
          <div>
            <p className="text-sm font-semibold text-gray-700">{title}</p>
            {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition"><X size={16} /></button>
        </div>
        <div className="overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  )
}

/* ── Create Task Modal ────────────────────────────────────────────── */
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

  const cls = 'w-full px-3 py-2 border border-gray-300 rounded text-sm text-gray-700 focus:outline-none focus:border-green-500'

  return (
    <ModalShell title="Create New Task" onClose={onClose}>
      <form onSubmit={submit} className="p-5 space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Task Name *</label>
          <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={cls} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
          <textarea rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className={`${cls} resize-none`} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Task Type</label>
            <select value={form.task_type} onChange={e => setForm({ ...form, task_type: e.target.value })} className={cls}>
              <option value="validation">Requires Proof Upload</option>
              <option value="non_validation">Manual Validation</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Total Items</label>
            <input type="number" min={1} value={form.total_items} onChange={e => setForm({ ...form, total_items: parseInt(e.target.value) || 1 })} className={cls} />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Due Date / Time</label>
          <input type="datetime-local" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} className={cls} />
        </div>

        {/* Location picker */}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Location</label>
          <LocationPicker value={location} onChange={setLocation} />
        </div>

        {/* Staff assignment */}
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
          <button type="button" onClick={onClose} className="flex-1 py-2 rounded border border-gray-300 text-xs text-gray-600 hover:bg-gray-50">Cancel</button>
          <button type="submit" disabled={loading} className="flex-1 py-2 rounded text-xs text-white font-semibold hover:opacity-90 disabled:opacity-60 transition" style={{ backgroundColor: '#7a9e7e' }}>
            {loading ? 'Creating…' : 'Create Task'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

/* ── Task Detail Modal ────────────────────────────────────────────── */
function TaskDetailModal({ task, onClose, onRefresh }) {
  const [rejectReason, setRejectReason] = useState('')
  const [showReject, setShowReject] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [loading, setLoading] = useState('')
  const [lightbox, setLightbox] = useState(null)

  const prog = task.progress || { approved: 0, submitted: 0, total: 1 }
  const pct = Math.round(((prog.submitted ?? prog.approved) / prog.total) * 100)
  const urgency = getUrgency(task)
  const isOverdue = urgency === 'overdue'

  const handleDelete = async () => {
    setLoading('delete')
    try {
      await api.delete(`/tasks/${task.id}/delete/`)
      onRefresh()
      onClose()
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete task.')
      setLoading('')
    }
  }

  const handleApprove = async () => {
    try {
      await api.post(`/tasks/${task.id}/approve/`)
      onRefresh()
      onClose()
    } catch (err) {
      alert(err.response?.data?.detail || 'Approval failed.')
    } finally {
      setLoading('')
    }
  }

  const handleReject = async () => {
    if (!rejectReason.trim()) return
    setLoading('reject')
    try {
      await api.post(`/tasks/${task.id}/reject/`, { reason: rejectReason })
      onRefresh()
      onClose()
    } catch (err) {
      alert(err.response?.data?.detail || 'Rejection failed.')
    } finally {
      setLoading('')
    }
  }

  const submissions = task.submissions || []

  return (
    <>
      <ModalShell title={task.name} sub={`Task #${task.id}`} onClose={onClose} wide>
        <div className="p-5 space-y-4">

          {/* Meta row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-gray-50 border border-gray-200 rounded p-3">
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-1">Status</p>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${STATUS_CLS[task.status] || ''}`}>
                {task.status?.replace('_', ' ').toUpperCase()}
              </span>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded p-3">
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-1">Progress</p>
              <p className="text-sm font-bold text-gray-700">{prog.submitted ?? prog.approved} / {prog.total} submitted</p>
              <div className="w-full h-1 bg-gray-200 rounded-full mt-1.5 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: '#7a9e7e' }} />
              </div>
              {prog.approved > 0 && (
                <p className="text-[10px] text-green-600 mt-1">{prog.approved} approved</p>
              )}
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded p-3">
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-1">Due Date</p>
              {task.due_date ? (
                <p className={`text-xs font-semibold ${isOverdue ? 'text-red-600' : 'text-gray-700'}`}>
                  {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  {isOverdue && ' — OVERDUE'}
                </p>
              ) : (
                <p className="text-xs text-gray-400">No deadline set</p>
              )}
            </div>
          </div>

          {/* Description */}
          {task.description && (
            <div>
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-1.5">Description</p>
              <p className="text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded px-3 py-2 leading-relaxed">
                {task.description}
              </p>
            </div>
          )}

          {/* Assigned staff */}
          <div>
            <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-1.5">Assigned Staff</p>
            <div className="flex flex-wrap gap-1.5">
              {task.assigned_to?.length > 0 ? task.assigned_to.map(u => (
                <span key={u.id} className="text-xs px-2 py-0.5 rounded border border-gray-300 bg-gray-50 text-gray-700">
                  {u.first_name} {u.last_name}
                </span>
              )) : <span className="text-xs text-gray-400">No staff assigned.</span>}
            </div>
          </div>

          {/* Proof images */}
          {submissions.length > 0 && (
            <div>
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-1.5">Proof Submissions</p>
              <div className="flex flex-wrap gap-2">
                {submissions.map((sub, i) => sub.image && (
                  <button
                    key={i}
                    onClick={() => setLightbox(sub.image)}
                    className="w-20 h-20 rounded border border-gray-200 overflow-hidden hover:border-green-500 transition group"
                  >
                    <img src={sub.image} alt={`Proof ${i + 1}`} className="w-full h-full object-cover group-hover:opacity-90" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Reject reason input */}
          {showReject && (
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Rejection Reason *</label>
              <textarea
                rows={2}
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="Explain why this task is being rejected..."
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm text-gray-700 focus:outline-none focus:border-red-400 resize-none"
              />
            </div>
          )}

          {/* Rejection note if already rejected */}
          {task.status === 'failed' && task.rejection_reason && (
            <div className="bg-red-50 border border-red-200 rounded px-3 py-2">
              <p className="text-[10px] text-red-500 font-semibold tracking-wider uppercase mb-0.5">Rejection Reason</p>
              <p className="text-xs text-red-700">{task.rejection_reason}</p>
            </div>
          )}

          {/* Actions */}
          {(task.status === 'pending' || task.status === 'in_progress') && (
            <div className="flex gap-2 pt-1 border-t border-gray-200">
              <button
                onClick={onClose}
                className="flex-1 py-2 rounded border border-gray-300 text-xs text-gray-600 hover:bg-gray-50 transition"
              >
                Close
              </button>
              {!showReject ? (
                <>
                  <button
                    onClick={() => setShowReject(true)}
                    className="flex-1 py-2 rounded border border-red-300 text-xs text-red-600 hover:bg-red-50 transition font-medium"
                  >
                    Reject
                  </button>
                  <button
                    onClick={handleApprove}
                    disabled={loading === 'approve'}
                    className="flex-1 py-2 rounded text-xs text-white font-semibold transition hover:opacity-90 disabled:opacity-60"
                    style={{ backgroundColor: '#7a9e7e' }}
                  >
                    {loading === 'approve' ? 'Approving…' : 'Approve'}
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setShowReject(false)}
                    className="flex-1 py-2 rounded border border-gray-300 text-xs text-gray-600 hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReject}
                    disabled={loading === 'reject' || !rejectReason.trim()}
                    className="flex-1 py-2 rounded bg-red-600 text-xs text-white font-semibold transition hover:opacity-90 disabled:opacity-60"
                  >
                    {loading === 'reject' ? 'Rejecting…' : 'Confirm Reject'}
                  </button>
                </>
              )}
            </div>
          )}

          {/* Delete section — always visible */}
          <div className="pt-1 border-t border-gray-100">
            {!confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                className="w-full py-1.5 rounded border border-red-200 text-xs text-red-500 hover:bg-red-50 hover:border-red-400 transition font-medium"
              >
                Delete Task
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded px-3 py-2">
                <p className="flex-1 text-xs text-red-700 font-medium">Are you sure? This cannot be undone.</p>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1 rounded border border-gray-300 text-xs text-gray-600 hover:bg-white transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={loading === 'delete'}
                  className="px-3 py-1 rounded bg-red-600 text-xs text-white font-semibold hover:bg-red-700 disabled:opacity-60 transition"
                >
                  {loading === 'delete' ? 'Deleting…' : 'Yes, Delete'}
                </button>
              </div>
            )}
          </div>

        </div>
      </ModalShell>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-6"
          onClick={() => setLightbox(null)}
        >
          <img src={lightbox} alt="Proof" className="max-h-full max-w-full rounded object-contain shadow-2xl" />
          <button
            className="absolute top-4 right-4 text-white/70 hover:text-white transition"
            onClick={() => setLightbox(null)}
          >
            <X size={24} />
          </button>
        </div>
      )}
    </>
  )
}

/* main page */
export default function Validate() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('active')
  const [urgencyFilter, setUrgencyFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [showCreate, setShowCreate] = useState(false)

  const fetchTasks = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const r = await api.get('/tasks/')
      setTasks(r.data)
      setSelected(prev => prev ? (r.data.find(t => t.id === prev.id) || null) : null)
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  const filtered = tasks.filter(t => {
    if (statusFilter === 'active' && t.status !== 'pending' && t.status !== 'in_progress') return false
    if (statusFilter === 'completed' && t.status !== 'completed') return false
    if (statusFilter === 'rejected' && t.status !== 'failed') return false
    const urg = getUrgency(t)
    if (urgencyFilter !== 'all' && urg !== urgencyFilter) return false
    if (search) {
      const q = search.toLowerCase()
      if (!t.name?.toLowerCase().includes(q) && !t.description?.toLowerCase().includes(q)) return false
    }
    return true
  })

  return (
    <div className="space-y-4">
      {/* header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-sm font-semibold text-gray-700">Validation Board</h1>
          <p className="text-xs text-gray-400 mt-0.5">Review and validate task submissions from staff</p>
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

      {/* filter bar */}
      <div className="bg-white border border-gray-200 rounded px-4 py-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-wrap">
        {/* search */}
        <div className="flex items-center gap-2 flex-1 min-w-48 bg-gray-50 border border-gray-200 rounded px-3 py-1.5">
          <Search size={13} className="text-gray-400 flex-shrink-0" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="bg-transparent text-xs text-gray-600 outline-none w-full"
          />
          {search && (
            <button onClick={() => setSearch('')} className="text-gray-300 hover:text-gray-500 transition">
              <X size={12} />
            </button>
          )}
        </div>

        {/* status filter */}
        <div className="flex items-center gap-1">
          {[
            { key: 'active',     label: 'Active' },
            { key: 'completed',  label: 'Validated' },
            { key: 'rejected',   label: 'Rejected' },
            { key: 'all',        label: 'All' },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                statusFilter === key ? 'text-white' : 'text-gray-500 border border-gray-200 bg-white hover:bg-gray-50'
              }`}
              style={statusFilter === key ? { backgroundColor: '#7a9e7e' } : {}}
            >
              {label}
            </button>
          ))}
        </div>

        {/* urgency filter */}
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-gray-400 font-semibold tracking-wider">URGENCY:</span>
          {['all', 'overdue', 'high', 'medium', 'low'].map(key => (
            <button
              key={key}
              onClick={() => setUrgencyFilter(key)}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase transition ${
                urgencyFilter === key
                  ? 'text-white'
                  : `border ${URGENCY_CLS[key] || 'border-gray-200 bg-white text-gray-500'} hover:opacity-80`
              }`}
              style={urgencyFilter === key ? { backgroundColor: '#7a9e7e' } : {}}
            >
              {key}
            </button>
          ))}
        </div>

        <span className="text-xs text-gray-400 ml-auto">{filtered.length} task{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* tasks table */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full min-w-[560px]">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              {['TASK NAME', 'ASSIGNED TO', 'PROGRESS', 'URGENCY', 'DUE DATE', 'STATUS'].map(h => (
                <th key={h} className="text-left text-[10px] font-semibold text-gray-500 tracking-wider px-4 py-2">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              [1, 2, 3].map(i => (
                <tr key={i}>
                  <td colSpan={6} className="px-4 py-3">
                    <div className="h-3 bg-gray-100 rounded animate-pulse w-3/4" />
                  </td>
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-xs text-gray-400">
                  No tasks match the current filters.
                </td>
              </tr>
            ) : (
              filtered.map(task => {
                const prog = task.progress || { approved: 0, submitted: 0, total: 1 }
                const pct = Math.round(((prog.submitted ?? prog.approved) / prog.total) * 100)
                const urg = getUrgency(task)
                return (
                  <tr
                    key={task.id}
                    className="hover:bg-gray-50 cursor-pointer transition"
                    onClick={() => setSelected(task)}
                  >
                    <td className="px-4 py-2.5">
                      <span className="text-sm text-gray-700 font-medium">{task.name}</span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-gray-500 max-w-36 truncate">
                      {task.assigned_to?.map(u => `${u.first_name} ${u.last_name}`).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: '#7a9e7e' }} />
                        </div>
                        <span className="text-[10px] text-gray-500 tabular-nums">{prog.submitted ?? prog.approved}/{prog.total}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      {urg !== 'none' && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${URGENCY_CLS[urg]}`}>
                          {URGENCY_LABEL[urg]}
                        </span>
                      )}
                    </td>
                    <td className={`px-4 py-2.5 text-xs ${urg === 'overdue' ? 'text-red-500 font-semibold' : 'text-gray-500'}`}>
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

      {selected && <TaskDetailModal task={selected} onClose={() => setSelected(null)} onRefresh={fetchTasks} />}
      {showCreate && <CreateTaskModal onClose={() => setShowCreate(false)} onCreated={fetchTasks} />}
    </div>
  )
}
