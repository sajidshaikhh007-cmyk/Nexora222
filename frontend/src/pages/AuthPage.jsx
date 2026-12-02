import { useState } from 'react'
import { Zap, ShieldCheck, Lock, Mail, User, BadgeCheck, UserCog, Loader2 } from 'lucide-react'
import clsx from 'clsx'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

export default function AuthPage() {
  const { login, register, authMode } = useAuth()
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    email: '',
    password: '',
    full_name: '',
    employee_id: '',
    role: 'employee',
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (mode === 'login') {
        const loggedUser = await login({ email: form.email, password: form.password })
        toast.success(`Welcome back, ${loggedUser.full_name}!`)
      } else {
        const result = await register(form)
        if (result.requiresEmailConfirmation) {
          toast.success('Account created! Please check your email to confirm, then sign in.')
          setMode('login')
        } else {
          toast.success(`Account created for ${result.user?.full_name || form.full_name}!`)
        }
      }
    } catch (err) {
      const msg = err?.response?.data?.detail || err?.message || 'Authentication failed'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const quickLogin = async (email, password) => {
    setForm((f) => ({ ...f, email, password }))
    setLoading(true)
    try {
      const loggedUser = await login({ email, password })
      toast.success(`Signed in as ${loggedUser.full_name} (${loggedUser.role})`)
    } catch (err) {
      toast.error(err?.response?.data?.detail || err?.message || 'Sign in failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#111315] text-[#E8EEF2] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#252A2E] border border-[#343A40] flex items-center justify-center shadow-lg">
            <Zap className="w-6 h-6 text-[#10A37F]" />
          </div>
          <h1 className="text-2xl font-display font-bold tracking-tight">Nexora Workforce Intelligence</h1>
          <p className="text-xs text-[#9AA5B1] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#10A37F]" />
            Role-Based Authentication &amp; Authorization ({authMode === 'supabase' ? 'Supabase Auth' : 'Supabase Schema Ready'})
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl bg-[#252A2E] border border-[#343A40] p-6 shadow-2xl space-y-5">
          {/* Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#191C1F] border border-[#343A40]">
            {[
              { id: 'login', label: 'Sign In' },
              { id: 'register', label: 'Create Account' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setMode(t.id)}
                className={clsx(
                  'py-2 rounded-lg text-xs font-semibold transition-all',
                  mode === t.id
                    ? 'bg-[#10A37F] text-white shadow'
                    : 'text-[#9AA5B1] hover:text-[#E8EEF2]'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#9AA5B1] absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                      placeholder="Sajid Shaikh"
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#191C1F] border border-[#343A40] text-sm text-[#E8EEF2] outline-none focus:border-[#10A37F]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1] mb-1">Employee ID</label>
                    <div className="relative">
                      <BadgeCheck className="w-4 h-4 text-[#9AA5B1] absolute left-3 top-2.5" />
                      <input
                        type="text"
                        required
                        value={form.employee_id}
                        onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
                        placeholder="EMP-1024"
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#191C1F] border border-[#343A40] text-sm text-[#E8EEF2] outline-none focus:border-[#10A37F]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1] mb-1">Role</label>
                    <div className="relative">
                      <UserCog className="w-4 h-4 text-[#9AA5B1] absolute left-3 top-2.5" />
                      <select
                        value={form.role}
                        onChange={(e) => setForm({ ...form, role: e.target.value })}
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#191C1F] border border-[#343A40] text-sm text-[#E8EEF2] outline-none focus:border-[#10A37F]"
                      >
                        <option value="employee">employee</option>
                        <option value="manager">manager</option>
                        <option value="admin">admin</option>
                      </select>
                    </div>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1">Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#9AA5B1] absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@nexora.com"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#191C1F] border border-[#343A40] text-sm text-[#E8EEF2] outline-none focus:border-[#10A37F]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#9AA5B1] absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#191C1F] border border-[#343A40] text-sm text-[#E8EEF2] outline-none focus:border-[#10A37F]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-[#10A37F] hover:bg-[#0E8F6F] disabled:opacity-50 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login' ? 'Sign In to Nexora' : 'Create Profile & Sign In'}
            </button>
          </form>

          {mode === 'login' && authMode === 'local' && (
            <div className="pt-3 border-t border-[#343A40] space-y-2">
              <p className="text-[11px] text-[#9AA5B1] text-center">Quick Role Demo Sign-In</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => quickLogin('admin@nexora.com', 'Admin@123')}
                  className="px-3 py-2 rounded-xl bg-[#191C1F] border border-[#343A40] hover:border-[#10A37F] text-xs font-medium text-[#CBD5E1] transition-colors"
                >
                  Admin (EMP-0001)
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => quickLogin('employee@nexora.com', 'Employee@123')}
                  className="px-3 py-2 rounded-xl bg-[#191C1F] border border-[#343A40] hover:border-[#10A37F] text-xs font-medium text-[#CBD5E1] transition-colors"
                >
                  Employee (EMP-0002)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
