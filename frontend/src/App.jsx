import { Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import Sidebar from './components/Layout/Sidebar'
import TopBar from './components/Layout/TopBar'
import DashboardPage from './pages/DashboardPage'
import RosterPage from './pages/RosterPage'
import AlertsPage from './pages/AlertsPage'
import ChatPage from './pages/ChatPage'
import AccessPage from './pages/AccessPage'
import AuthPage from './pages/AuthPage'
import { AuthProvider, useAuth } from './context/AuthContext'

function AppShell() {
  const [dark, setDark] = useState(true)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const { user, loading } = useAuth()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('nexora-theme', dark ? 'dark' : 'light')
  }, [dark])

  if (loading) {
    return (
      <div className="dark flex h-screen items-center justify-center bg-[#111315] text-[#E8EEF2]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-[#10A37F] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#9AA5B1]">Verifying authentication session...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <AuthPage />
  }

  return (
    <div className="dark flex h-screen overflow-hidden font-inter bg-[#111315] text-[#E8EEF2]">
      <Sidebar collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} dark={true} />
      <div className="flex flex-col flex-1 overflow-hidden bg-[#111315]">
        <TopBar dark={true} setDark={setDark} collapsed={sidebarCollapsed} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#111315]">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage dark={true} />} />
            <Route path="/roster" element={<RosterPage dark={true} />} />
            <Route path="/alerts" element={<AlertsPage dark={true} />} />
            <Route path="/chat" element={<ChatPage dark={true} />} />
            <Route path="/access" element={<AccessPage />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" toastOptions={{ style: { background: '#252A2E', color: '#E8EEF2', border: '1px solid #343A40' } }} />
      <AppShell />
    </AuthProvider>
  )
}
