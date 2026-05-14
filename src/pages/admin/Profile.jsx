import { useState, useRef } from 'react'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import { Camera, Eye, EyeOff, CheckCircle, AlertCircle, Edit2, Save, X } from 'lucide-react'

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

export default function Profile() {
  const { user, updateUser } = useAuth()

  const [editingRole, setEditingRole] = useState(false)
  const [roleInput,   setRoleInput]   = useState(user?.barangay_role || '')
  const [roleSaving,  setRoleSaving]  = useState(false)
  const [roleMsg,     setRoleMsg]     = useState(null)

  const [avatarSrc,     setAvatarSrc]     = useState(user?.profile_photo_url || null)
  const [avatarLoading, setAvatarLoading] = useState(false)
  const [avatarMsg,     setAvatarMsg]     = useState(null)
  const fileRef = useRef(null)

  const saveRole = async () => {
    setRoleSaving(true)
    setRoleMsg(null)
    try {
      const { data } = await api.patch('/profile/update/', { barangay_role: roleInput })
      updateUser({ barangay_role: data.barangay_role, profile_photo_url: data.profile_photo_url })
      setEditingRole(false)
      setRoleMsg({ type: 'success', text: 'Role saved.' })
    } catch {
      setRoleMsg({ type: 'error', text: 'Failed to save role.' })
    } finally {
      setRoleSaving(false)
    }
  }

  const handleAvatar = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setAvatarLoading(true)
    setAvatarMsg(null)
    const formData = new FormData()
    formData.append('profile_photo', file)
    try {
      const { data } = await api.patch('/profile/update/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      const url = data.profile_photo_url
      setAvatarSrc(url)
      updateUser({ profile_photo_url: url })
      setAvatarMsg({ type: 'success', text: 'Photo updated.' })
    } catch {
      setAvatarMsg({ type: 'error', text: 'Failed to upload photo.' })
    } finally {
      setAvatarLoading(false)
    }
  }

  const [pwForm,    setPwForm]    = useState({ old_password: '', new_password: '', confirm_password: '' })
  const [pwShow,    setPwShow]    = useState({ old: false, new: false, confirm: false })
  const [pwLoading, setPwLoading] = useState(false)
  const [pwMsg,     setPwMsg]     = useState(null)

  const handlePwSubmit = async (e) => {
    e.preventDefault()
    if (pwForm.new_password !== pwForm.confirm_password) {
      setPwMsg({ type: 'error', text: 'New passwords do not match.' })
      return
    }
    setPwLoading(true)
    setPwMsg(null)
    try {
      await api.post('/change-password/', {
        old_password: pwForm.old_password,
        new_password: pwForm.new_password,
      })
      setPwMsg({ type: 'success', text: 'Password changed successfully.' })
      setPwForm({ old_password: '', new_password: '', confirm_password: '' })
    } catch (err) {
      const detail = err.response?.data?.detail || err.response?.data?.old_password?.[0] || 'Failed to change password.'
      setPwMsg({ type: 'error', text: detail })
    } finally {
      setPwLoading(false)
    }
  }

  if (!user) return null

  const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`

  const InfoRow = ({ label, value }) => (
    <div className="bg-gray-50 border border-gray-200 rounded px-3 py-2">
      <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-0.5">{label}</p>
      <p className="text-xs text-gray-700">{value || '—'}</p>
    </div>
  )

  return (
    <div className="flex justify-center w-full">
    <div className="space-y-4 max-w-2xl w-full">
      <div>
        <h1 className="text-sm font-semibold text-gray-700">My Profile</h1>
        <p className="text-xs text-gray-400 mt-0.5">View and manage your account details</p>
      </div>

      {/* profile */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <div className="h-20 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #1a2b1c 0%, #3d6b42 55%, #7a9e7e 100%)' }}>
          {/* sum bushi */}
          <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full border border-white/10" />
          <div className="absolute -top-5 -right-5 w-20 h-20 rounded-full border border-white/10" />
          <div className="absolute top-2 right-10 w-7 h-7 rounded-full bg-white/5" />
          <div className="absolute -bottom-12 -left-12 w-36 h-36 rounded-full bg-black/10" />
          <div className="absolute top-3 left-1/3 w-1.5 h-1.5 rounded-full bg-white/25" />
          <div className="absolute top-7 left-1/2 w-1 h-1 rounded-full bg-white/20" />
          <div className="absolute bottom-3 left-1/4 w-2 h-2 rounded-full bg-white/10" />
        </div>
        <div className="px-5 pb-5">
          <div className="-mt-7 mb-4 flex items-end gap-3">
            <div className="relative flex-shrink-0">
              {avatarLoading ? (
                <div className="w-14 h-14 rounded border-2 border-white shadow-md flex items-center justify-center bg-gray-100">
                  <div className="w-4 h-4 border-2 border-gray-300 border-t-green-500 rounded-full animate-spin" />
                </div>
              ) : avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt="Avatar"
                  className="w-14 h-14 rounded border-2 border-white shadow-md object-cover"
                  onError={() => setAvatarSrc(null)}
                />
              ) : (
                <div
                  className="w-14 h-14 rounded border-2 border-white shadow-md flex items-center justify-center text-white text-lg font-bold"
                  style={{ backgroundColor: '#7a9e7e' }}
                >
                  {initials}
                </div>
              )}
              <button
                onClick={() => fileRef.current?.click()}
                disabled={avatarLoading}
                className="absolute -bottom-1 -right-1 w-5 h-5 rounded bg-white border border-gray-300 shadow flex items-center justify-center hover:bg-gray-50 transition disabled:opacity-50"
                title="Change photo"
              >
                <Camera size={10} className="text-gray-500" />
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatar} />
            </div>
            <div className="mb-1">
              <p className="text-base font-semibold text-white drop-shadow">{user.first_name} {user.last_name}</p>
              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold border bg-white/15 text-white border-white/30">
                  {user.is_staff ? 'ADMINISTRATOR' : 'STAFF'}
                </span>
                {user.barangay_role && (
                  <span className="text-[11px] text-white/75">
                    {roleLabel(user.barangay_role)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {avatarMsg && (
            <div className={`flex items-center gap-2 px-3 py-2 rounded border text-xs mb-3 ${
              avatarMsg.type === 'success'
                ? 'bg-green-50 border-green-200 text-green-700'
                : 'bg-red-50 border-red-200 text-red-600'
            }`}>
              {avatarMsg.type === 'success' ? <CheckCircle size={13} /> : <AlertCircle size={13} />}
              {avatarMsg.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <InfoRow label="Email"     value={user.email} />
            <InfoRow label="ID Number" value={user.id_number} />
            <InfoRow label="Phone"     value={user.phone_number} />

            {/* barangay role */}
            <div className="bg-gray-50 border border-gray-200 rounded px-3 py-2">
              <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mb-0.5">Barangay Role</p>
              {editingRole ? (
                <div className="flex items-center gap-1.5 mt-0.5">
                  <select
                    value={roleInput}
                    onChange={e => setRoleInput(e.target.value)}
                    className="flex-1 text-xs text-gray-700 bg-white border border-gray-300 rounded px-2 py-0.5 focus:outline-none focus:border-green-500 min-w-0"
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
                    <Save size={12} />
                  </button>
                  <button
                    onClick={() => { setEditingRole(false); setRoleInput(user.barangay_role || '') }}
                    className="text-gray-400 hover:text-gray-600 transition"
                  >
                    <X size={12} />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <p className="text-xs text-gray-700 truncate flex-1">
                    {user.barangay_role
                      ? roleLabel(user.barangay_role)
                      : <span className="text-gray-400 italic">Not set</span>}
                  </p>
                  <button
                    onClick={() => { setRoleInput(user.barangay_role || ''); setEditingRole(true); setRoleMsg(null) }}
                    className="text-gray-300 hover:text-green-500 transition flex-shrink-0"
                  >
                    <Edit2 size={11} />
                  </button>
                </div>
              )}
              {roleMsg && (
                <p className={`text-[10px] mt-1 ${roleMsg.type === 'success' ? 'text-green-600' : 'text-red-500'}`}>
                  {roleMsg.text}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* change pass */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-200 bg-gray-50">
          <p className="text-sm font-semibold text-gray-700">Change Password</p>
          <p className="text-xs text-gray-400 mt-0.5">Update your login password</p>
        </div>
        <form onSubmit={handlePwSubmit} className="p-5 space-y-3">
          {[
            { key: 'old_password',     label: 'Current Password',     showKey: 'old' },
            { key: 'new_password',     label: 'New Password',         showKey: 'new' },
            { key: 'confirm_password', label: 'Confirm New Password', showKey: 'confirm' },
          ].map(({ key, label, showKey }) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
              <div className="flex border border-gray-300 rounded focus-within:border-green-500 transition overflow-hidden">
                <input
                  type={pwShow[showKey] ? 'text' : 'password'}
                  value={pwForm[key]}
                  onChange={e => setPwForm(p => ({ ...p, [key]: e.target.value }))}
                  className="flex-1 px-3 py-2 text-sm text-gray-700 focus:outline-none bg-transparent"
                  required
                />
                <button
                  type="button"
                  onClick={() => setPwShow(s => ({ ...s, [showKey]: !s[showKey] }))}
                  className="px-3 text-gray-400 hover:text-gray-600 transition"
                >
                  {pwShow[showKey] ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
          ))}

          {pwMsg && (
            <div className={`flex items-center gap-2 px-3 py-2 rounded border text-xs ${
              pwMsg.type === 'success'
                ? 'bg-green-50 border-green-200 text-green-700'
                : 'bg-red-50 border-red-200 text-red-600'
            }`}>
              {pwMsg.type === 'success' ? <CheckCircle size={13} /> : <AlertCircle size={13} />}
              {pwMsg.text}
            </div>
          )}

          <button
            type="submit"
            disabled={pwLoading}
            className="w-full py-2 rounded text-xs text-white font-semibold transition hover:opacity-90 disabled:opacity-60"
            style={{ backgroundColor: '#7a9e7e' }}
          >
            {pwLoading ? 'Updating…' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
    </div>
  )
}
