import { useEffect, useState } from 'react'
import axios from 'axios'
import { MapPin, Calendar, Users, X, ChevronLeft, ChevronRight } from 'lucide-react'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const BRAND = {
  dark:    '#1a2b1c',
  mid:     '#263a28',
  accent:  '#7a9e7e',
  light:   '#9cb89f',
  bg:      '#eef0ee',
}

const STATUS_META = {
  pending:     { label: 'Pending',     bg: '#fefce8', color: '#854d0e', border: '#fde68a' },
  in_progress: { label: 'In Progress', bg: '#eff6ff', color: '#1e40af', border: '#bfdbfe' },
  completed:   { label: 'Completed',   bg: '#f0fdf4', color: '#166534', border: '#bbf7d0' },
  failed:      { label: 'Failed',      bg: '#fef2f2', color: '#991b1b', border: '#fecaca' },
}

const STATUS_BAR = {
  pending:     '#f59e0b',
  in_progress: BRAND.accent,
  completed:   '#22c55e',
  failed:      '#ef4444',
}

const FILTERS = [
  { key: 'all',         label: 'All Projects' },
  { key: 'overdue',     label: 'Overdue' },
  { key: 'pending',     label: 'Pending' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed',   label: 'Completed' },
  { key: 'failed',      label: 'Failed' },
]

function isOverdue(task) {
  if (!task.due_date) return false
  if (task.status === 'completed' || task.status === 'failed') return false
  return new Date(task.due_date) < new Date()
}

function fmtDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })
}

/* progress is {approved, submitted, total} from the API - kylie */
function pct(prog) {
  if (!prog || !prog.total) return 0
  return Math.round((prog.submitted / prog.total) * 100)
}

function approvedPhotos(task) {
  return (task.submissions || [])
    .filter(s => s.image && s.validation_status === 'approved')
    .map(s => ({ url: s.image, submittedBy: s.submitted_by, time: s.submitted_time }))
}

function StatusBadge({ status }) {
  const m = STATUS_META[status] || STATUS_META.pending
  return (
    <span
      className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border tracking-wide"
      style={{ background: m.bg, color: m.color, borderColor: m.border }}
    >
      {m.label.toUpperCase()}
    </span>
  )
}

function OverdueBadge() {
  return (
    <span
      className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border tracking-wide"
      style={{ background: '#fff7ed', color: '#9a3412', borderColor: '#fed7aa' }}
    >
      OVERDUE
    </span>
  )
}

/*  photo gallery */
function Gallery({ photos }) {
  const [idx, setIdx] = useState(0)
  if (!photos.length) return (
    <div
      className="w-full flex flex-col items-center justify-center gap-2 rounded text-sm"
      style={{ aspectRatio: '16/9', background: '#f3f4f6', color: '#9ca3af' }}
    >
      <svg width="36" height="36" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
      No approved photos yet
    </div>
  )
  const prev = () => setIdx(i => (i - 1 + photos.length) % photos.length)
  const next = () => setIdx(i => (i + 1) % photos.length)
  return (
    <div className="space-y-1.5">
      <div className="relative w-full rounded overflow-hidden bg-black" style={{ aspectRatio: '16/9' }}>
        <img src={photos[idx].url} alt={`Photo ${idx + 1}`} className="w-full h-full object-contain" />
        {photos.length > 1 && (
          <>
            <button onClick={prev} className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-1 transition">
              <ChevronLeft size={16} />
            </button>
            <button onClick={next} className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-1 transition">
              <ChevronRight size={16} />
            </button>
            <span className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-0.5 rounded-full">
              {idx + 1} / {photos.length}
            </span>
          </>
        )}
      </div>
      {photos[idx].submittedBy && (
        <p className="text-xs text-gray-500">
          Photo by {photos[idx].submittedBy.first_name} {photos[idx].submittedBy.last_name} &middot; {fmtDate(photos[idx].time)}
        </p>
      )}
    </div>
  )
}

/*  task detail modal */
function TaskModal({ task, onClose }) {
  const photos  = approvedPhotos(task)
  const prog    = task.progress || { approved: 0, submitted: 0, total: task.total_items || 1 }
  const percent = pct(prog)
  const overdue = isOverdue(task)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4" style={{ backgroundColor: 'rgba(0,0,0,0.55)' }} onClick={onClose}>
      <div
        className="w-full max-w-2xl rounded shadow-2xl flex flex-col bg-white border border-gray-200"
        style={{ maxHeight: '95vh' }}
        onClick={e => e.stopPropagation()}
      >
        {/* header */}
        <div className="flex-shrink-0 flex items-start justify-between px-5 py-4 border-b border-gray-200" style={{ background: BRAND.dark }}>
          <div className="flex-1 min-w-0 pr-4">
            <p className="text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: BRAND.light }}>
              Barangay Project
            </p>
            <h2 className="text-base font-bold text-white leading-snug">{task.name}</h2>
          </div>
          <div className="flex items-center gap-2 shrink-0 mt-0.5 flex-wrap justify-end">
            <StatusBadge status={task.status} />
            {overdue && <OverdueBadge />}
            <button onClick={onClose} className="text-gray-400 hover:text-white transition ml-1">
              <X size={16} />
            </button>
          </div>
        </div>
        {overdue && (
          <div className="flex-shrink-0 px-5 py-2 text-xs font-semibold" style={{ background: '#fff7ed', color: '#9a3412', borderBottom: '1px solid #fed7aa' }}>
            &#9888; This project is past its target completion date and has not yet been completed.
          </div>
        )}

        {/* scrollable body */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="p-5 space-y-5">

            {/* photos */}
            <Gallery photos={photos} />

            {/* progress */}
            <div>
              <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                <span className="font-semibold uppercase tracking-wide">Progress</span>
                <span>{prog.submitted} / {prog.total} submitted &mdash; {percent}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-gray-200 overflow-hidden">
                <div
                  className="h-2 rounded-full transition-all"
                  style={{ width: `${percent}%`, backgroundColor: STATUS_BAR[task.status] || BRAND.accent }}
                />
              </div>
            </div>

            {/* desc */}
            {task.description && (
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Description</p>
                <p className="text-sm text-gray-700 leading-relaxed">{task.description}</p>
              </div>
            )}

            {/* info grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {task.location && (
                <div className="bg-gray-50 border border-gray-200 rounded p-3">
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Location</p>
                  <div className="flex items-start gap-1.5 text-sm text-gray-700">
                    <MapPin size={12} className="mt-0.5 shrink-0" style={{ color: BRAND.accent }} />
                    <span>{task.location}</span>
                  </div>
                </div>
              )}
              <div className="bg-gray-50 border border-gray-200 rounded p-3">
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Date Started</p>
                <div className="flex items-center gap-1.5 text-sm text-gray-700">
                  <Calendar size={12} style={{ color: BRAND.accent }} />
                  {fmtDate(task.date_created)}
                </div>
              </div>
              {task.due_date && (
                <div className="bg-gray-50 border border-gray-200 rounded p-3">
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Target Completion</p>
                  <div className="flex items-center gap-1.5 text-sm text-gray-700">
                    <Calendar size={12} style={{ color: BRAND.accent }} />
                    {fmtDate(task.due_date)}
                  </div>
                </div>
              )}
              <div className="bg-gray-50 border border-gray-200 rounded p-3">
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Total Items</p>
                <p className="text-sm text-gray-700">{task.total_items}</p>
              </div>
            </div>

            {/* assigned personnel */}
            {task.assigned_to && task.assigned_to.length > 0 && (
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Assigned Personnel</p>
                <div className="flex flex-wrap gap-2">
                  {task.assigned_to.map(p => (
                    <div key={p.id} className="flex items-center gap-1.5 rounded-full px-3 py-1 border border-gray-200 bg-gray-50">
                      <div
                        className="w-5 h-5 rounded-full text-white text-[10px] flex items-center justify-center font-bold shrink-0"
                        style={{ backgroundColor: BRAND.dark }}
                      >
                        {p.first_name?.[0]}{p.last_name?.[0]}
                      </div>
                      <span className="text-xs text-gray-700">{p.first_name} {p.last_name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* footer */}
        <div
          className="flex-shrink-0 px-5 py-2.5 text-xs text-center border-t"
          style={{ background: BRAND.mid, color: BRAND.light, borderColor: BRAND.mid }}
        >
          Published for public transparency &mdash; Barangay Management
        </div>
      </div>
    </div>
  )
}

/*  task card */
function TaskCard({ task, onClick }) {
  const photos  = approvedPhotos(task)
  const thumb   = photos[0]?.url || null
  const prog    = task.progress || { approved: 0, submitted: 0, total: task.total_items || 1 }
  const percent = pct(prog)
  const overdue = isOverdue(task)

  return (
    <button
      onClick={onClick}
      className="text-left bg-white border border-gray-200 rounded shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col group"
      style={overdue ? { borderColor: '#fed7aa' } : {}}
      onMouseEnter={e => e.currentTarget.style.borderColor = overdue ? '#fb923c' : BRAND.accent}
      onMouseLeave={e => e.currentTarget.style.borderColor = overdue ? '#fed7aa' : ''}
    >
      {/* overdue ribbon */}
      {overdue && (
        <div className="w-full text-center text-[10px] font-bold py-1 tracking-widest" style={{ background: '#fff7ed', color: '#9a3412', borderBottom: '1px solid #fed7aa' }}>
          &#9888; OVERDUE
        </div>
      )}

      {/* thumbnail, binago ko to ampanget tingnan - kylie */}
      <div className="w-full overflow-hidden bg-gray-100" style={{ aspectRatio: '16/9' }}>
        {thumb ? (
          <img src={thumb} alt={task.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1" style={{ color: '#d1d5db' }}>
            <svg width="30" height="30" fill="none" viewBox="0 0 24 24" stroke="currentColor"> 
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span className="text-xs">No photo yet</span>
          </div>
        )}
      </div>

      {/* content */}
      <div className="p-4 flex-1 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold text-gray-900 leading-snug flex-1">{task.name}</h3>
          <div className="flex flex-col items-end gap-1">
            <StatusBadge status={task.status} />
            {overdue && <OverdueBadge />}
          </div>
        </div>

        {task.description && (
          <p className="text-xs text-gray-500 line-clamp-2">{task.description}</p>
        )}

        <div className="mt-auto pt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-400">
          {task.location && (
            <span className="flex items-center gap-1">
              <MapPin size={11} style={{ color: BRAND.accent }} />
              {task.location.length > 32 ? task.location.slice(0, 32) + '…' : task.location}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Calendar size={11} style={{ color: BRAND.accent }} />
            {fmtDate(task.date_created)}
          </span>
          {task.assigned_to?.length > 0 && (
            <span className="flex items-center gap-1">
              <Users size={11} style={{ color: BRAND.accent }} />
              {task.assigned_to.length} personnel
            </span>
          )}
        </div>

        {/* progress bar */}
        <div className="w-full h-1.5 rounded-full bg-gray-200 overflow-hidden mt-1">
          <div
            className="h-1.5 rounded-full transition-all"
            style={{ width: `${percent}%`, backgroundColor: STATUS_BAR[task.status] || BRAND.accent }}
          />
        </div>
      </div>
    </button>
  )
}

/* main public page*/
export default function PublicPage() {
  const [tasks, setTasks]     = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')
  const [filter, setFilter]   = useState('all')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    axios.get(`${BASE_URL}/api/public/tasks/`)
      .then(r => setTasks(r.data))
      .catch(() => setError('Could not load projects. Please try again later.'))
      .finally(() => setLoading(false))
  }, [])

  const visible = filter === 'all'
    ? tasks
    : filter === 'overdue'
      ? tasks.filter(isOverdue)
      : tasks.filter(t => t.status === filter)

  const counts = FILTERS.slice(1).reduce((acc, f) => {
    acc[f.key] = f.key === 'overdue'
      ? tasks.filter(isOverdue).length
      : tasks.filter(t => t.status === f.key).length
    return acc
  }, {})

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: BRAND.bg }}>

      {/* header, ginawa kong gov-style */}
      <header style={{ backgroundColor: BRAND.dark }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-5 py-3 sm:py-4 flex items-center gap-3 sm:gap-4">
          <div
            className="w-9 h-9 sm:w-11 sm:h-11 rounded-full border-2 flex items-center justify-center shrink-0"
            style={{ borderColor: BRAND.accent, backgroundColor: 'rgba(122,158,126,0.15)' }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={BRAND.light} strokeWidth="1.5">
              <circle cx="12" cy="12" r="9"/>
              <path d="M12 3v18M3 12h18"/>
            </svg>
          </div>
          <div>
            <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-widest" style={{ color: BRAND.accent }}>
              Republic of the Philippines
            </p>
            <h1 className="text-sm sm:text-base font-bold text-white leading-tight">Barangay Project Transparency Portal</h1>
            <p className="text-[10px] sm:text-[11px]" style={{ color: BRAND.light }}>
              Public Dashboard &mdash; All projects are visible to the community
            </p>
          </div>
        </div>
        <div className="h-0.5" style={{ backgroundColor: '#c9a227' }} />
      </header>

      <main className="max-w-6xl mx-auto w-full px-4 sm:px-5 py-5 sm:py-8 flex-1">

        {/* intro */}
        <div className="mb-6">
          <h2 className="text-lg font-bold text-gray-800">Community Projects</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Browse all barangay projects and their status. Published in the interest of transparency and good governance.
          </p>
        </div>

        {/* stats cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
          {/* overdue cards */}
          <div
            className="bg-white border border-gray-200 rounded p-3 shadow-sm"
            style={{ borderLeft: '3px solid #fb923c' }}
          >
            <p className="text-xs text-gray-500 mb-1">Overdue</p>
            <p className="text-2xl font-bold" style={{ color: BRAND.dark }}>{counts['overdue'] ?? 0}</p>
          </div>
          {FILTERS.filter(f => f.key !== 'all' && f.key !== 'overdue').map(f => {
            const m = STATUS_META[f.key]
            return (
              <div
                key={f.key}
                className="bg-white border border-gray-200 rounded p-3 shadow-sm"
                style={{ borderLeft: `3px solid ${STATUS_BAR[f.key]}` }}
              >
                <p className="text-xs text-gray-500 mb-1">{m.label}</p>
                <p className="text-2xl font-bold" style={{ color: BRAND.dark }}>{counts[f.key] ?? 0}</p>
              </div>
            )
          })}
        </div>

        {/* filter tabs */}
        <div className="flex gap-2 flex-wrap mb-6">
          {FILTERS.map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className="px-4 py-1.5 rounded text-xs font-semibold border transition-all"
              style={
                filter === f.key
                  ? { backgroundColor: BRAND.dark, color: '#fff', borderColor: BRAND.dark }
                  : { backgroundColor: '#fff', color: '#374151', borderColor: '#d1d5db' }
              }
              onMouseEnter={e => { if (filter !== f.key) e.currentTarget.style.borderColor = BRAND.accent }}
              onMouseLeave={e => { if (filter !== f.key) e.currentTarget.style.borderColor = '#d1d5db' }}
            >
              {f.label}
              {f.key !== 'all' && (
                <span className="ml-1.5" style={{ color: filter === f.key ? BRAND.light : '#9ca3af' }}>
                  {counts[f.key] ?? 0}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* states */}
        {loading && (
          <div className="flex items-center justify-center py-24 gap-2" style={{ color: BRAND.accent }}>
            <div className="w-5 h-5 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: BRAND.accent, borderTopColor: 'transparent' }} />
            <span className="text-sm text-gray-500">Loading projects...</span>
          </div>
        )}
        {error && <div className="text-center py-16 text-red-600 text-sm">{error}</div>}
        {!loading && !error && visible.length === 0 && (
          <div className="text-center py-20 text-gray-400 text-sm">No projects found for this filter.</div>
        )}
        {!loading && !error && visible.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map(task => (
              <TaskCard key={task.id} task={task} onClick={() => setSelected(task)} />
            ))}
          </div>
        )}
      </main>

      {/* footer */}
      <footer className="border-t border-gray-200 bg-white">
        <div className="max-w-6xl mx-auto px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-400">
          <span>Barangay Project Monitoring System &mdash; Public Transparency Portal</span>
          <span>Republic of the Philippines</span>
        </div>
      </footer>

      {selected && <TaskModal task={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
