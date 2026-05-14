import { useEffect, useState } from 'react'
import api from '../../api/axios'
import { Search, X, CheckCircle, XCircle, Bug, Clock } from 'lucide-react'

const TABS = [
  { key: 'validated', label: 'Validated Tasks',  icon: CheckCircle, color: 'text-green-500' },
  { key: 'rejected',  label: 'Rejected Tasks',   icon: XCircle,     color: 'text-red-500' },
  { key: 'reports',   label: 'Bug Reports',      icon: Bug,         color: 'text-orange-400' },
]

function DetailModal({ item, type, onClose }) {
  const isReport = type === 'reports'
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded shadow-xl border border-gray-200 w-full max-w-lg flex flex-col" style={{ maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-gray-50 flex-shrink-0">
          <p className="text-sm font-semibold text-gray-700">
            {isReport ? 'Bug Report Detail' : type === 'validated' ? 'Validated Task' : 'Rejected Task'}
          </p>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition"><X size={16} /></button>
        </div>
        <div className="p-5 space-y-3 overflow-y-auto flex-1">
          {isReport ? (
            <>
              <Row label="Task"       value={`Task #${item.task}`} />
              <Row label="Reported By" value={`${item.reported_by?.first_name || ''} ${item.reported_by?.last_name || ''}`} />
              <Row label="Reason"     value={item.reason} />
              {item.details && <Row label="Details" value={item.details} />}
              <Row label="Status"     value={item.resolved ? 'Resolved' : 'Open'} />
              <Row label="Reported At" value={new Date(item.reported_at).toLocaleString()} />
            </>
          ) : (
            <>
              <Row label="Task Name"   value={item.name} />
              {item.description && <Row label="Description" value={item.description} />}
              <Row label="Status"      value={item.status} />
              <Row label="Progress"    value={`${item.progress?.approved ?? 0} / ${item.progress?.total ?? 1} items`} />
              <Row label="Assigned To" value={item.assigned_to?.map(u => `${u.first_name} ${u.last_name}`).join(', ') || '—'} />
              {item.due_date && <Row label="Due Date" value={new Date(item.due_date).toLocaleDateString()} />}
              {item.status === 'failed' && item.rejection_reason && (
                <Row label="Rejection Reason" value={item.rejection_reason} highlight />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, highlight }) {
  return (
    <div className="bg-gray-50 border border-gray-200 rounded px-3 py-2">
      <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-0.5">{label}</p>
      <p className={`text-xs ${highlight ? 'text-red-600 font-medium' : 'text-gray-700'}`}>{value}</p>
    </div>
  )
}

export default function ReportHistory() {
  const [activeTab, setActiveTab] = useState('validated')
  const [tasks, setTasks] = useState([])
  const [bugReports, setBugReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      api.get('/tasks/'),
      api.get('/reports/').catch(() => ({ data: [] })),
    ]).then(([t, r]) => {
      setTasks(t.data)
      setBugReports(Array.isArray(r.data) ? r.data : [])
    }).finally(() => setLoading(false))
  }, [])

  const validated = tasks.filter(t => t.status === 'completed')
  const rejected  = tasks.filter(t => t.status === 'failed')

  const getItems = () => {
    if (activeTab === 'validated') return validated
    if (activeTab === 'rejected')  return rejected
    return bugReports
  }

  const filtered = getItems().filter(item => {
    if (!search) return true
    const q = search.toLowerCase()
    return activeTab === 'reports'
      ? item.reason?.toLowerCase().includes(q) || item.details?.toLowerCase().includes(q)
      : item.name?.toLowerCase().includes(q) || item.description?.toLowerCase().includes(q)
  })

  const counts = { validated: validated.length, rejected: rejected.length, reports: bugReports.length }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-sm font-semibold text-gray-700">Report History</h1>
        <p className="text-xs text-gray-400 mt-0.5">Historical records of validated tasks, rejections, and bug reports</p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-gray-200 overflow-x-auto">
        {TABS.map(({ key, label, icon: Icon, color }) => (
          <button
            key={key}
            onClick={() => { setActiveTab(key); setSearch('') }}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-medium border-b-2 transition -mb-px ${
              activeTab === key
                ? 'border-green-600 text-green-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Icon size={13} className={activeTab === key ? 'text-green-600' : color} />
            {label}
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
              activeTab === key ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
            }`}>
              {counts[key]}
            </span>
          </button>
        ))}
      </div>

      {/* search */}
      <div className="bg-white border border-gray-200 rounded px-4 py-2.5 flex items-center gap-3">
        <div className="flex items-center gap-2 flex-1 bg-gray-50 border border-gray-200 rounded px-3 py-1.5">
          <Search size={13} className="text-gray-400 flex-shrink-0" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search records..."
            className="bg-transparent text-xs text-gray-600 outline-none w-full"
          />
          {search && <button onClick={() => setSearch('')} className="text-gray-300 hover:text-gray-500"><X size={12} /></button>}
        </div>
        <span className="text-xs text-gray-400">{filtered.length} record{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* table */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full min-w-[480px]">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              {(activeTab === 'reports'
                ? ['TASK', 'REPORTED BY', 'REASON', 'STATUS', 'DATE']
                : ['TASK NAME', 'DESCRIPTION', 'PROGRESS', 'DATE']
              ).map(h => (
                <th key={h} className="text-left text-[10px] font-semibold text-gray-500 tracking-wider px-4 py-2">{h}</th>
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
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-xs text-gray-400">
                  No records found.
                </td>
              </tr>
            ) : activeTab === 'reports' ? (
              filtered.map((item, i) => (
                <tr key={item.id || i} className="hover:bg-gray-50 cursor-pointer transition" onClick={() => setSelected(item)}>
                  <td className="px-4 py-2.5 text-xs text-gray-700">Task #{item.task}</td>
                  <td className="px-4 py-2.5 text-xs text-gray-600">
                    {item.reported_by?.first_name} {item.reported_by?.last_name}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-600 max-w-48 truncate">{item.reason}</td>
                  <td className="px-4 py-2.5">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                      item.resolved ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-yellow-50 text-yellow-700 border border-yellow-200'
                    }`}>
                      {item.resolved ? 'RESOLVED' : 'OPEN'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-400">
                    {new Date(item.reported_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                </tr>
              ))
            ) : (
              filtered.map((item, i) => {
                const prog = item.progress || { approved: 0, total: 1 }
                return (
                  <tr key={item.id || i} className="hover:bg-gray-50 cursor-pointer transition" onClick={() => setSelected(item)}>
                    <td className="px-4 py-2.5 text-sm text-gray-700 font-medium">{item.name}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-500 max-w-48 truncate">
                      {item.description || '—'}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-gray-500 tabular-nums">
                      {prog.approved}/{prog.total}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-gray-400">
                      {new Date(item.date_created).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
        </div>
      </div>

      {selected && <DetailModal item={selected} type={activeTab} onClose={() => setSelected(null)} />}
    </div>
  )
}
