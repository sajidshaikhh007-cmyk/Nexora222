import { useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, CalendarRange, Bell, MessageSquare, ChevronLeft, ChevronRight, Settings, Zap } from 'lucide-react'
import clsx from 'clsx'

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/roster', label: 'Smart Roster', icon: CalendarRange },
  { path: '/alerts', label: 'Alerts & Notifications', icon: Bell },
  { path: '/chat', label: 'AI Chat', icon: MessageSquare },
]

export default function Sidebar({ collapsed, setCollapsed }) {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <aside
      className={clsx(
        'flex flex-col h-full border-r transition-all duration-300 z-20 flex-shrink-0 bg-[#111315] border-[#252A2E]',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-[#252A2E] flex-shrink-0">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 bg-[#252A2E] border border-[#343A40]">
          <Zap className="w-5 h-5 text-[#10A37F]" />
        </div>
        {!collapsed && (
          <div className="animate-fade-in overflow-hidden">
            <span className="text-lg font-display font-bold tracking-tight text-[#E8EEF2]">Nexora</span>
            <p className="text-[11px] font-medium tracking-wider uppercase text-[#9AA5B1]">Workforce Intelligence</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
          const active = location.pathname === path || location.pathname.startsWith(path + '/')
          return (
            <div
              key={path}
              onClick={() => navigate(path)}
              className={clsx(
                'sidebar-item',
                active ? 'active text-[#E8EEF2]' : 'text-[#9AA5B1]'
              )}
              title={collapsed ? label : ''}
            >
              <Icon
                className={clsx(
                  'w-5 h-5 flex-shrink-0',
                  active ? 'text-[#10A37F]' : 'text-[#9AA5B1]'
                )}
              />
              {!collapsed && (
                <span className="animate-fade-in whitespace-nowrap overflow-hidden text-ellipsis">
                  {label}
                </span>
              )}
            </div>
          )
        })}
      </nav>

      {/* Bottom */}
      <div className="border-t border-[#252A2E] px-2.5 py-3 space-y-1 flex-shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-3 px-3 py-2 rounded-xl animate-fade-in text-[#9AA5B1]">
            <div className="w-8 h-8 rounded-full bg-[#252A2E] border border-[#343A40] flex items-center justify-center text-[#E8EEF2] text-xs font-bold flex-shrink-0">
              M
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate text-[#E8EEF2]">Manager</p>
              <p className="text-xs truncate text-[#9AA5B1]">Admin</p>
            </div>
            <Settings className="w-4 h-4 cursor-pointer hover:text-[#E8EEF2] transition-colors" />
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center p-2 rounded-xl transition-colors text-[#9AA5B1] hover:bg-[#252A2E] hover:text-[#E8EEF2]"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  )
}
