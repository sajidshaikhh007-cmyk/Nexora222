import { useEffect, useState } from 'react'
import { ShieldCheck, User, KeyRound, Users, CheckCircle2, Lock } from 'lucide-react'
import clsx from 'clsx'
import toast from 'react-hot-toast'
import { authApi } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function AccessPage() {
  const { user, updateProfile, hasRole } = useAuth()
  const [fullName, setFullName] = useState(user?.full_name || '')
  const [employeeId, setEmployeeId] = useState(user?.employee_id || '')
  const [saving, setSaving] = useState(false)
  const [profiles, setProfiles] = useState([])
  const [loadingProfiles, setLoadingProfiles] = useState(false)

  const canViewDirectory = hasRole('admin', 'manager')
  const isAdmin = hasRole('admin')

  useEffect(() => {
    setFullName(user?.full_name || '')
    setEmployeeId(user?.employee_id || '')
  }, [user])

  const loadProfiles = () => {
    if (!canViewDirectory) return
    setLoadingProfiles(true)
    authApi.listProfiles()
      .then((r) => setProfiles(Array.isArray(r.data) ? r.data : []))
      .catch(() => setProfiles([]))
      .finally(() => setLoadingProfiles(false))
  }

  useEffect(() => {
    loadProfiles()
  }, [canViewDirectory])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await updateProfile({ full_name: fullName, employee_id: employeeId })
      toast.success('Profile updated')
      loadProfiles()
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handleRoleChange = async (userId, newRole) => {
    try {
      await authApi.updateRole(userId, newRole)
      toast.success(`Role updated to ${newRole}`)
      setProfiles((prev) => prev.map((p) => (p.id === userId ? { ...p, role: newRole } : p)))
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Failed to update role')
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Grid: User Profile & RBAC Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Authenticated Profile Card matching Supabase Schema */}
        <div className="card card-dark space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <User className="w-5 h-5 text-[#10A37F]" />
              <h2 className="section-heading">My Authenticated Profile</h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase bg-[#10A37F]/15 text-[#34D399] border border-[#10A37F]/30">
              {user?.role}
            </span>
          </div>

          <div className="rounded-xl bg-[#191C1F] border border-[#343A40] p-3.5 space-y-2 text-xs">
            <div className="flex justify-between gap-3">
              <span className="text-[#9AA5B1]">id (uuid / auth.users.id)</span>
              <span className="font-mono text-[#E8EEF2] truncate">{user?.id}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#9AA5B1]">email</span>
              <span className="text-[#E8EEF2]">{user?.email}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#9AA5B1]">employee_id</span>
              <span className="font-mono text-[#E8EEF2]">{user?.employee_id || '—'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#9AA5B1]">role</span>
              <span className="font-semibold text-[#34D399]">{user?.role}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#9AA5B1]">created_at (timestamptz)</span>
              <span className="font-mono text-[#CBD5E1]">{user?.created_at || '—'}</span>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#9AA5B1] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#191C1F] border border-[#343A40] text-sm text-[#E8EEF2] outline-none focus:border-[#10A37F]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9AA5B1] mb-1">Employee ID</label>
                <input
                  type="text"
                  required
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#191C1F] border border-[#343A40] text-sm text-[#E8EEF2] outline-none focus:border-[#10A37F]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#10A37F] hover:bg-[#0E8F6F] disabled:opacity-50 text-white text-xs font-semibold transition-colors"
            >
              {saving ? 'Saving...' : 'Update Profile'}
            </button>
          </form>
        </div>

        {/* Role-Based Authorization Matrix */}
        <div className="card card-dark space-y-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-[#10A37F]" />
            <h2 className="section-heading">Authorization &amp; Role Permissions</h2>
          </div>

          <div className="space-y-2.5 text-xs">
            {[
              {
                role: 'admin',
                desc: 'Full control: manage user roles, employees, OR-Tools roster generation, alerts, dashboard, and AI Chat.',
              },
              {
                role: 'manager',
                desc: 'Operations control: add/edit/upload employees, generate rosters, create/delete alerts, view profiles, and AI Chat.',
              },
              {
                role: 'employee',
                desc: 'Standard access: view dashboard analytics, inspect schedules, read/acknowledge alerts, and use AI Chat.',
              },
            ].map((item) => {
              const active = user?.role === item.role
              return (
                <div
                  key={item.role}
                  className={clsx(
                    'p-3 rounded-xl border flex items-start gap-2.5',
                    active
                      ? 'bg-[#10A37F]/10 border-[#10A37F]/40 text-[#E8EEF2]'
                      : 'bg-[#191C1F] border-[#343A40] text-[#9AA5B1]'
                  )}
                >
                  {active ? (
                    <CheckCircle2 className="w-4 h-4 text-[#10A37F] mt-0.5 flex-shrink-0" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
                  )}
                  <div>
                    <p className="font-semibold uppercase tracking-wide text-[11px]">{item.role}</p>
                    <p className="mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Profiles Directory (Admin / Manager only) */}
      <div className="card card-dark space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#10A37F]" />
            <h2 className="section-heading">User Profiles &amp; Role Assignment</h2>
          </div>
          {!canViewDirectory && (
            <span className="inline-flex items-center gap-1.5 text-xs text-amber-400">
              <Lock className="w-3.5 h-3.5" /> Admin / Manager required
            </span>
          )}
        </div>

        {!canViewDirectory ? (
          <p className="text-sm text-[#9AA5B1]">
            Your current role (<span className="font-semibold text-[#E8EEF2]">{user?.role}</span>) does not have permission to view or manage all organization profiles.
          </p>
        ) : loadingProfiles ? (
          <p className="text-sm text-[#9AA5B1]">Loading profiles...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#343A40] text-[#9AA5B1] uppercase tracking-wider">
                  <th className="py-2.5 px-3">Full Name</th>
                  <th className="py-2.5 px-3">Employee ID</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Auth UUID</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Created At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#343A40]">
                {profiles.map((p) => (
                  <tr key={p.id} className="hover:bg-[#191C1F]/60">
                    <td className="py-2.5 px-3 font-medium text-[#E8EEF2]">{p.full_name}</td>
                    <td className="py-2.5 px-3 font-mono text-[#CBD5E1]">{p.employee_id || '—'}</td>
                    <td className="py-2.5 px-3 text-[#9AA5B1]">{p.email || '—'}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#9AA5B1]">{String(p.id).slice(0, 14)}…</td>
                    <td className="py-2.5 px-3">
                      {isAdmin ? (
                        <select
                          value={p.role}
                          onChange={(e) => handleRoleChange(p.id, e.target.value)}
                          className="px-2 py-1 rounded-lg bg-[#191C1F] border border-[#343A40] text-xs text-[#E8EEF2] outline-none focus:border-[#10A37F]"
                        >
                          <option value="employee">employee</option>
                          <option value="manager">manager</option>
                          <option value="admin">admin</option>
                        </select>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-[#191C1F] border border-[#343A40] uppercase font-semibold">
                          {p.role}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#9AA5B1]">{p.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
