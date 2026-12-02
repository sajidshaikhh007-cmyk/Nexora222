import { Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Sidebar from './components/Layout/Sidebar'
import TopBar from './components/Layout/TopBar'
import DashboardPage from './pages/DashboardPage'
import RosterPage from './pages/RosterPage'
import AlertsPage from './pages/AlertsPage'
import ChatPage from './pages/ChatPage'

export default function App() {
  const [dark, setDark] = useState(true)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('nexora-theme', dark ? 'dark' : 'light')
  }, [dark])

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
          </Routes>
        </main>
      </div>
    </div>
  )
}
