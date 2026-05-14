import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const userData = await login(form.email, form.password)
      navigate(userData?.is_staff ? '/admin/dashboard' : '/staff/dashboard')
    } catch {
      setError('Invalid username or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col sm:flex-row" style={{ backgroundColor: '#eef0ee' }}>

      {/* left panel */}
      <div
        className="sm:w-72 sm:flex-shrink-0 flex flex-col justify-between p-6 sm:p-8"
        style={{ backgroundColor: '#1a2b1c' }}
      >
        <div>
          <div className="flex items-center gap-2.5 mb-6 sm:mb-10">
            <div
              className="w-8 h-8 rounded flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: '#7a9e7e' }}
            >
              <ShieldCheck size={16} className="text-white" />
            </div>
            <div className="leading-tight">
              <p className="text-white text-xs font-semibold tracking-wider">BARANGAY</p>
              <p className="text-[9px] tracking-widest" style={{ color: '#7a9e7e' }}>MONITORING SYSTEM</p>
            </div>
          </div>

          <h1 className="text-white text-xl sm:text-2xl font-bold leading-snug sm:mt-12">
            Barangay Task<br />Monitoring System
          </h1>
          <p className="mt-3 text-xs leading-relaxed hidden sm:block" style={{ color: '#5a7d5e' }}>
            Local Government Unit — Centralized task tracking and submission
            validation platform for barangay operations.
          </p>
        </div>

        <p className="text-[10px] tracking-wider border-t pt-4 hidden sm:block" style={{ color: '#3d5440', borderColor: '#263a28' }}>
          FOR AUTHORIZED PERSONNEL ONLY
        </p>
      </div>

      {/* right panel */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-sm">
          <div className="bg-white border border-gray-200 rounded shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
              <h2 className="text-sm font-semibold text-gray-700">Sign In</h2>
              <p className="text-xs text-gray-400 mt-0.5">Enter your credentials to continue</p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Email Address</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm text-gray-700 focus:outline-none focus:border-green-500 transition"
                  autoComplete="email"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Password</label>
                <div className="flex border border-gray-300 rounded focus-within:border-green-500 transition overflow-hidden">
                  <input
                    required
                    type={showPw ? 'text' : 'password'}
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                    className="flex-1 px-3 py-2 text-sm text-gray-700 focus:outline-none bg-transparent"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="px-3 text-gray-400 hover:text-gray-600 transition bg-transparent"
                  >
                    {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="px-3 py-2 bg-red-50 border border-red-200 rounded">
                  <p className="text-xs text-red-600">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 rounded text-sm text-white font-semibold tracking-wide transition hover:opacity-90 disabled:opacity-60"
                style={{ backgroundColor: '#7a9e7e' }}
              >
                {loading ? 'Signing in…' : 'SIGN IN'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
