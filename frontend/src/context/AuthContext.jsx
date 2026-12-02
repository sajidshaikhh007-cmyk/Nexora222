import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { authApi, AUTH_TOKEN_KEY } from '../api/client'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authMode, setAuthMode] = useState('local')

  const loadCurrentUser = useCallback(async () => {
    try {
      const cfg = await authApi.getConfig().catch(() => null)
      if (cfg?.data?.provider) setAuthMode(cfg.data.provider)

      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession()
        const sbToken = data?.session?.access_token
        if (sbToken) {
          localStorage.setItem(AUTH_TOKEN_KEY, sbToken)
        }
      }

      const token = localStorage.getItem(AUTH_TOKEN_KEY)
      if (!token) {
        setUser(null)
        return
      }
      const res = await authApi.me()
      setUser(res.data)
    } catch {
      localStorage.removeItem(AUTH_TOKEN_KEY)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCurrentUser()
  }, [loadCurrentUser])

  const login = async ({ email, password }) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw new Error(error.message)
      if (data?.session?.access_token) {
        localStorage.setItem(AUTH_TOKEN_KEY, data.session.access_token)
      }
      const meRes = await authApi.me()
      setUser(meRes.data)
      return meRes.data
    }

    const res = await authApi.login({ email, password })
    const token = res.data?.access_token
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token)
    setUser(res.data.user)
    return res.data.user
  }

  const register = async ({ email, password, full_name, employee_id, role }) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name, employee_id, role },
        },
      })
      if (error) throw new Error(error.message)
      if (data?.session?.access_token) {
        localStorage.setItem(AUTH_TOKEN_KEY, data.session.access_token)
        const meRes = await authApi.me()
        setUser(meRes.data)
        return { user: meRes.data, requiresEmailConfirmation: false }
      }
      return { user: null, requiresEmailConfirmation: true }
    }

    const res = await authApi.register({ email, password, full_name, employee_id, role })
    const token = res.data?.access_token
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token)
    if (res.data?.user && token) setUser(res.data.user)
    return {
      user: res.data?.user,
      requiresEmailConfirmation: Boolean(res.data?.requires_email_confirmation),
    }
  }

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut().catch(() => {})
    }
    localStorage.removeItem(AUTH_TOKEN_KEY)
    setUser(null)
  }

  const updateProfile = async (payload) => {
    const res = await authApi.updateMe(payload)
    setUser(res.data)
    return res.data
  }

  const hasRole = (...roles) => {
    if (!user?.role) return false
    return roles.includes(user.role.toLowerCase())
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authMode,
        login,
        register,
        logout,
        updateProfile,
        refreshProfile: loadCurrentUser,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
