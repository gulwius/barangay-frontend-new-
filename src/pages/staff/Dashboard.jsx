import { useState, useEffect, useCallback, useRef } from 'react'
import { Search, AlertTriangle, X, FileImage, ChevronRight, Camera } from 'lucide-react'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'

/* helpers */
const STATUS_CLS = {
  pending:     'bg-yellow-50 text-yellow-700 border border-yellow-200',
  in_progress: 'bg-blue-50   text-blue-700   border border-blue-200',
  completed:   'bg-green-50  text-green-700  border border-green-200',
  failed:      'bg-red-50    text-red-700    border border-red-200',
}

const STATUS_BORDER = {
  pending:     '#f59e0b',
  in_progress: '#3b82f6',
  completed:   '#7a9e7e',
  failed:      '#b5796a',
}

const SUB_CLS = {
  approved: { wrap: 'bg-green-50 border-green-200', badge: 'bg-green-100 text-green-700' },
  rejected: { wrap: 'bg-red-50 border-red-200',     badge: 'bg-red-100 text-red-700' },
  pending:  { wrap: 'bg-gray-50 border-gray-200',   badge: 'bg-yellow-100 text-yellow-700' },
}

function getUrgency(task) {
  if (task.status === 'completed' || task.status === 'failed') return 'none'
  if (!task.due_date) return 'none'
  const diff = new Date(task.due_date) - new Date()
  if (diff < 0)         return 'overdue'
  if (diff < 86400000)  return 'high'
  if (diff < 259200000) return 'medium'
  return 'low'
}

function fmt(dt, opts) {
  return new Date(dt).toLocaleDateString('en-US', opts || { month: 'short', day: 'numeric', year: 'numeric' })
}

/* modals */
function ModalShell({ title, sub, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded shadow-xl border border-gray-200 w-full max-w-2xl flex flex-col"
        style={{ maxHeight: '90vh' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-gray-50 flex-shrink-0">
          <div>
            <p className="text-sm font-semibold text-gray-700">{title}</p>
            {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
            <X size={16} />
          </button>
        </div>
        <div className="overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  )
}

/* task detail modal */
function TaskDetailModal({ task, onClose, onRefresh }) {
  const { user } = useAuth()
  const [file, setFile]           = useState(null)
  const [preview, setPreview]     = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [showReport, setShowReport] = useState(false)
  const [reportForm, setReportForm] = useState({ reason: '', details: '' })
  const [reporting, setReporting] = useState(false)
  const [lightbox, setLightbox]   = useState(null)
  const cameraInputRef = useRef(null)

  const prog      = task.progress || { approved: 0, submitted: 0, total: 1 }
  const pct       = Math.round(((prog.submitted ?? prog.approved) / prog.total) * 100)
  const urgency   = getUrgency(task)
  const isActive  = task.status === 'pending' || task.status === 'in_progress'
  const subs      = task.submissions || []

  const handleFileChange = (e) => {
    const f = e.target.files[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const clearFile = () => { setFile(null); setPreview(null) }

  const handleSubmit = async () => {
    if (!file) return
    setSubmitting(true)
    setSubmitError('')
    try {
      // Try to get GPS position, but don't block submission if unavailable
      let latitude = null
      let longitude = null
      if (navigator.geolocation) {
        try {
          const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 8000,
            })
          })
          latitude = position.coords.latitude
          longitude = position.coords.longitude
        } catch {
          // Location unavailable or denied — submit without it
        }
      }

      const fd = new FormData()
      fd.append('image', file)
      if (latitude !== null) fd.append('latitude', latitude)
      if (longitude !== null) fd.append('longitude', longitude)
      await api.post(`/tasks/${task.id}/submit/`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      clearFile()
      await onRefresh()   // wait for refresh so modal updates with new submission - kylie
    } catch (err) {
      setSubmitError(err.response?.data?.error || err.response?.data?.detail || 'Upload failed. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReport = async () => {
    if (!reportForm.reason) return
    setReporting(true)
    try {
      await api.post(`/tasks/${task.id}/report/`, reportForm)
      setReportForm({ reason: '', details: '' })
      setShowReport(false)
    } catch {
      // swallow
    } finally {
      setReporting(false)
    }
  }

  const typeLabel = task.task_type === 'validation'
    ? 'Proof upload required'
    : 'Manual validation'

  return (
    <>
      <ModalShell title={task.name} sub={`Task #${task.id} · ${typeLabel}`} onClose={onClose}>
        <div className="p-5 space-y-5">

          {/* Meta grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-gray-50 border border-gray-200 rounded p-3">
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-1.5">Status</p>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${STATUS_CLS[task.status] || ''}`}>
                {task.status?.replace('_', ' ').toUpperCase()}
              </span>
              {(urgency === 'overdue' || urgency === 'high') && (
                <span className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded font-semibold border ${
                  urgency === 'overdue'
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : 'bg-orange-50 text-orange-700 border-orange-200'
                }`}>
                  {urgency === 'overdue' ? 'OVERDUE' : 'DUE SOON'}
                </span>
              )}
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded p-3">
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-1">Progress</p>
              <p className="text-sm font-bold text-gray-700">{prog.submitted ?? prog.approved} / {prog.total} submitted</p>
              <div className="w-full h-1 bg-gray-200 rounded-full mt-1.5 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${pct}%`, backgroundColor: '#7a9e7e' }}
                />
              </div>
              {prog.approved > 0 && (
                <p className="text-[10px] text-green-600 mt-1">{prog.approved} approved by admin</p>
              )}
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded p-3">
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-1">Due Date</p>
              {task.due_date ? (
                <p className={`text-xs font-semibold ${urgency === 'overdue' ? 'text-red-600' : 'text-gray-700'}`}>
                  {fmt(task.due_date)}
                </p>
              ) : (
                <p className="text-xs text-gray-400">No deadline set</p>
              )}
            </div>
          </div>

          {/* desc*/}
          {task.description && (
            <div>
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-1.5">Description</p>
              <p className="text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded px-3 py-2 leading-relaxed">
                {task.description}
              </p>
            </div>
          )}

          {/* loc */}
          {task.location && (
            <div>
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-1.5">Location</p>
              <p className="text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded px-3 py-2 flex items-center gap-1.5">
                <span>📍</span> {task.location}
              </p>
              {task.latitude && task.longitude && (
                <div className="mt-2 rounded border border-gray-200 overflow-hidden" style={{ height: 180 }}>
                  <iframe
                    title="Task location map"
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${task.longitude - 0.008},${task.latitude - 0.008},${task.longitude + 0.008},${task.latitude + 0.008}&layer=mapnik&marker=${task.latitude},${task.longitude}`}
                    style={{ width: '100%', height: '100%', border: 'none' }}
                  />
                </div>
              )}
            </div>
          )}

          {/* assigned staff */}
          <div>
            <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-1.5">Assigned Staff</p>
            <div className="flex flex-wrap gap-1.5">
              {task.assigned_to?.length > 0 ? task.assigned_to.map(u => (
                <span
                  key={u.id}
                  className={`text-xs px-2 py-0.5 rounded border font-medium ${
                    u.id === user?.id
                      ? 'bg-green-50 border-green-300 text-green-700'
                      : 'bg-gray-50 border-gray-200 text-gray-600'
                  }`}
                >
                  {u.first_name} {u.last_name}{u.id === user?.id ? ' (you)' : ''}
                </span>
              )) : <span className="text-xs text-gray-400">No staff assigned.</span>}
            </div>
          </div>

          {/* submission history */}
          {subs.length > 0 && (
            <div>
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-2">Submission History</p>
              <div className="space-y-1.5">
                {subs.map((sub, i) => {
                  const cls = SUB_CLS[sub.validation_status] || SUB_CLS.pending
                  return (
                    <div
                      key={i}
                      className={`flex items-center gap-3 px-3 py-2 rounded border text-xs ${cls.wrap}`}
                    >
                      {sub.image && (
                        <button
                          onClick={() => setLightbox(sub.image)}
                          className="w-10 h-10 rounded object-cover flex-shrink-0 border border-gray-200 overflow-hidden hover:opacity-80 transition"
                        >
                          <img src={sub.image} alt="Proof" className="w-full h-full object-cover" />
                        </button>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-700 truncate">
                          {sub.submitted_by?.first_name} {sub.submitted_by?.last_name}
                          {sub.submitted_by?.id === user?.id && <span className="text-gray-400 font-normal"> (you)</span>}
                        </p>
                        <p className="text-gray-400">
                          {new Date(sub.submitted_time).toLocaleString('en-US', {
                            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                          })}
                        </p>
                        {sub.rejection_reason && (
                          <p className="text-red-600 mt-0.5">Reason: {sub.rejection_reason}</p>
                        )}
                      </div>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold flex-shrink-0 ${cls.badge}`}>
                        {sub.validation_status?.toUpperCase()}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* upload proof (validation type+active only) */}
          {task.task_type === 'validation' && isActive && (
            <div className="border border-gray-200 rounded p-4 space-y-3 bg-gray-50">
              <p className="text-[10px] text-gray-500 font-semibold tracking-wider uppercase">Upload Proof</p>

              {/* preview */}
              {preview && (
                <div className="flex flex-col items-center gap-1">
                  <img src={preview} alt="Preview" className="max-h-44 rounded object-contain border border-gray-200 bg-white p-1 w-full" />
                </div>
              )}

              {/* picker button */}
              {!preview && (
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="w-full flex flex-col items-center justify-center gap-1.5 rounded border-2 border-dashed border-gray-300 hover:border-green-400 bg-white py-4 transition cursor-pointer"
                >
                  <Camera size={22} className="text-gray-400" />
                  <span className="text-xs text-gray-500">Take a Photo</span>
                </button>
              )}

              {/* hidden input */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileChange}
              />

              {preview && (
                <button
                  type="button"
                  onClick={clearFile}
                  className="text-[10px] text-gray-400 hover:text-red-500 transition"
                >
                  Remove photo
                </button>
              )}

              {submitError && (
                <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded px-3 py-1.5">
                  {submitError}
                </p>
              )}

              <button
                onClick={handleSubmit}
                disabled={!file || submitting}
                className="w-full py-2 rounded text-xs text-white font-semibold transition hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: '#7a9e7e' }}
              >
                {submitting ? 'Uploading…' : 'Submit Proof'}
              </button>
            </div>
          )}

          {/* non-validation tasks: info box */}
          {task.task_type === 'non_validation' && isActive && (
            <div className="bg-blue-50 border border-blue-200 rounded px-3 py-2.5">
              <p className="text-xs text-blue-700">
                This task is manually validated by the admin. Continue the assigned work and the admin will mark it complete.
              </p>
            </div>
          )}

          {/* report issue */}
          <div className="pt-1 border-t border-gray-100">
            {!showReport ? (
              <button
                onClick={() => setShowReport(true)}
                className="text-xs text-gray-400 hover:text-orange-500 transition flex items-center gap-1"
              >
                <ChevronRight size={11} /> Report an issue with this task
              </button>
            ) : (
              <div className="space-y-2">
                <p className="text-[10px] text-gray-500 font-semibold tracking-wider uppercase">Report Issue</p>
                <select
                  value={reportForm.reason}
                  onChange={e => setReportForm({ ...reportForm, reason: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm text-gray-700 focus:outline-none focus:border-orange-400"
                >
                  <option value="">Select a reason…</option>
                  <option value="unclear">Task instructions unclear</option>
                  <option value="access">Cannot access location</option>
                  <option value="resources">Missing resources / equipment</option>
                  <option value="safety">Safety concern</option>
                  <option value="other">Other</option>
                </select>
                <textarea
                  rows={2}
                  value={reportForm.details}
                  onChange={e => setReportForm({ ...reportForm, details: e.target.value })}
                  placeholder="Additional details (optional)…"
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm text-gray-700 focus:outline-none focus:border-orange-400 resize-none"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => { setShowReport(false); setReportForm({ reason: '', details: '' }) }}
                    className="flex-1 py-1.5 rounded border border-gray-300 text-xs text-gray-600 hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReport}
                    disabled={!reportForm.reason || reporting}
                    className="flex-1 py-1.5 rounded text-xs text-white font-semibold bg-orange-500 hover:bg-orange-600 disabled:opacity-50 transition"
                  >
                    {reporting ? 'Sending…' : 'Submit Report'}
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      </ModalShell>

      {/* lightbox */}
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
const TABS = [
  { key: 'all',       label: 'All' },
  { key: 'active',    label: 'Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'failed',    label: 'Rejected' },
]

export default function StaffDashboard() {
  const { user } = useAuth()
  const [tasks, setTasks]     = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab]         = useState('all')
  const [search, setSearch]   = useState('')
  const [selected, setSelected] = useState(null)

  const fetchTasks = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const r = await api.get('/my-tasks/')
      setTasks(r.data)
      setSelected(prev => prev ? (r.data.find(t => t.id === prev.id) || null) : null)
    } catch {
      // for auth errors
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  const filtered = tasks.filter(t => {
    const matchTab =
      tab === 'all'    ? true :
      tab === 'active' ? (t.status === 'pending' || t.status === 'in_progress') :
      t.status === tab
    const matchSearch = !search || t.name.toLowerCase().includes(search.toLowerCase())
    return matchTab && matchSearch
  })

  const counts = {
    total:     tasks.length,
    active:    tasks.filter(t => t.status === 'pending' || t.status === 'in_progress').length,
    completed: tasks.filter(t => t.status === 'completed').length,
    overdue:   tasks.filter(t => getUrgency(t) === 'overdue').length,
  }

  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="space-y-4">

      {/* header */}
      <div>
        <h1 className="text-sm font-semibold text-gray-700">My Tasks</h1>
        <p className="text-xs text-gray-400 mt-0.5">
          {greeting}, {user?.first_name}. Here are your assigned tasks.
        </p>
      </div>

      {/* stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'ASSIGNED', value: counts.total,     color: '#374151' },
          { label: 'ACTIVE',   value: counts.active,    color: '#1d4ed8' },
          { label: 'DONE',     value: counts.completed, color: '#15803d' },
          { label: 'OVERDUE',  value: counts.overdue,   color: '#b91c1c' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white border border-gray-200 rounded p-3 sm:p-4">
            <p className="text-[10px] font-semibold text-gray-400 tracking-widest">{label}</p>
            <p className="text-2xl sm:text-3xl font-bold mt-1 sm:mt-1.5 tabular-nums" style={{ color }}>
              {loading ? '—' : value}
            </p>
          </div>
        ))}
      </div>

      {/* filter bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-white border border-gray-200 rounded px-3 py-2">
        <div className="flex gap-1 overflow-x-auto pb-0.5 sm:pb-0">
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className="px-3 py-1 rounded text-xs font-medium transition"
              style={
                tab === t.key
                  ? { backgroundColor: '#7a9e7e', color: '#fff' }
                  : { color: '#6b7280' }
              }
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex-1 flex items-center gap-2 border-t sm:border-t-0 sm:border-l border-gray-200 pt-2 sm:pt-0 sm:pl-3">
          <Search size={12} className="text-gray-400 flex-shrink-0" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search tasks…"
            className="flex-1 text-xs text-gray-700 focus:outline-none bg-transparent"
          />
        </div>
      </div>

      {/* task list */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white border border-gray-200 rounded p-4 animate-pulse">
              <div className="h-3 bg-gray-100 rounded w-1/3 mb-2" />
              <div className="h-2 bg-gray-100 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded py-16 text-center">
          <p className="text-xs text-gray-400">
            {tab === 'all' ? 'No tasks assigned to you yet.' : `No ${tab} tasks.`}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(task => {
            const prog    = task.progress || { approved: 0, submitted: 0, total: 1 }
            const pct     = Math.round(((prog.submitted ?? prog.approved) / prog.total) * 100)
            const urgency = getUrgency(task)

            return (
              <div
                key={task.id}
                onClick={() => setSelected(task)}
                className="bg-white border border-gray-200 rounded p-4 cursor-pointer hover:shadow-sm transition group"
                style={{ borderLeft: `3px solid ${STATUS_BORDER[task.status] || '#d1d5db'}` }}
              >
                <div className="flex items-start justify-between gap-2 sm:gap-4">

                  {/* Left: info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-gray-700 group-hover:text-gray-900 truncate">
                        {task.name}
                      </p>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold flex-shrink-0 ${STATUS_CLS[task.status] || ''}`}>
                        {task.status?.replace('_', ' ').toUpperCase()}
                      </span>
                      {urgency === 'overdue' && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-red-50 text-red-600 border border-red-200 flex items-center gap-1 flex-shrink-0">
                          <AlertTriangle size={9} /> OVERDUE
                        </span>
                      )}
                      {urgency === 'high' && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-orange-50 text-orange-600 border border-orange-200 flex-shrink-0">
                          DUE SOON
                        </span>
                      )}
                    </div>

                    {task.description && (
                      <p className="text-xs text-gray-400 mt-1 truncate">{task.description}</p>
                    )}

                    {task.location && (
                      <p className="text-xs text-gray-400 mt-0.5 truncate">📍 {task.location}</p>
                    )}
                  </div>

                  {/* Right: date + progress */}
                  <div className="text-right flex-shrink-0 space-y-1.5">
                    <p className="text-[10px] text-gray-400">
                      {task.due_date
                        ? fmt(task.due_date, { month: 'short', day: 'numeric' })
                        : 'No deadline'}
                    </p>
                    <div className="flex items-center gap-2 justify-end">
                      <div className="w-20 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: '#7a9e7e' }}
                        />
                      </div>
                      <span className="text-[10px] text-gray-500 tabular-nums w-7 text-right">{pct}%</span>
                    </div>
                    <p className="text-[10px] text-gray-300">
                      {task.task_type === 'validation' ? 'Proof upload' : 'Manual'}
                    </p>
                  </div>

                </div>
              </div>
            )
          })}
        </div>
      )}

      {selected && (
        <TaskDetailModal
          task={selected}
          onClose={() => setSelected(null)}
          onRefresh={() => fetchTasks(true)}
        />
      )}
    </div>
  )
}
