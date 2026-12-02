import { useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/roster': 'Smart Roster',
  '/alerts': 'Alerts & Notifications',
  '/chat': 'AI Chat',
  '/access': 'Access & Profile',
}

export default function TopBar() {
  const location = useLocation()
  const { user } = useAuth()
  const title = PAGE_TITLES[location.pathname] || 'Nexora'

  return (
    <header className="h-16 flex items-center justify-between px-6 border-b flex-shrink-0 bg-[#111315] border-[#252A2E] text-[#E8EEF2]">
      <div className="flex items-center gap-3">
        <h1 className="font-display text-lg font-semibold tracking-tight text-[#E8EEF2]">{title}</h1>
        {user?.employee_id && (
          <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono bg-[#252A2E] text-[#9AA5B1] border border-[#343A40]">
            {user.employee_id}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#252A2E] text-[#E8EEF2] border border-[#343A40]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#10A37F]" />
          <span className="uppercase">{user?.role || 'user'}</span>
        </span>
      </div>
    </header>
  )
}
