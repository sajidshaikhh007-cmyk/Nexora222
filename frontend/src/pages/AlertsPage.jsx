import { useEffect, useState } from 'react'
import { RefreshCw, Lock } from 'lucide-react'
import clsx from 'clsx'
import toast from 'react-hot-toast'
import { alertsApi } from '../api/client'
import { useAuth } from '../context/AuthContext'
import AlertCard from '../components/Alerts/AlertCard'
import AlertForm from '../components/Alerts/AlertForm'

export default function AlertsPage({ dark }) {
  const { hasRole } = useAuth()
  const canManage = hasRole('admin', 'manager')
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [formLoading, setFormLoading] = useState(false)
  const [filter, setFilter] = useState('all') // 'all' | 'unread'

  const fetchAlerts = (unreadOnly = false) => {
    setLoading(true)
    alertsApi.getAll(unreadOnly)
      .then(r => setAlerts(r.data || []))
      .catch(() => setAlerts([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchAlerts(filter === 'unread') }, [filter])

  const handleCreate = (data) => {
    setFormLoading(true)
    alertsApi.create(data)
      .then(() => {
        toast.success('Alert sent!')
        fetchAlerts(filter === 'unread')
      })
      .catch(() => toast.error('Failed to create alert'))
      .finally(() => setFormLoading(false))
  }

  const handleMarkRead = (id) => {
    alertsApi.markRead(id)
      .then(() => {
        setAlerts(a => a.map(x => x.id === id ? { ...x, is_read: true } : x))
        toast.success('Marked as read')
      })
      .catch(() => toast.error('Failed'))
  }

  const handleDelete = (id) => {
    alertsApi.delete(id)
      .then(() => {
        setAlerts(a => a.filter(x => x.id !== id))
        toast.success('Alert deleted')
      })
      .catch(() => toast.error('Failed to delete'))
  }

  const unreadCount = alerts.filter(a => !a.is_read).length
  const displayed = filter === 'unread' ? alerts.filter(a => !a.is_read) : alerts

  return (
    <div className="max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Create Alert (Manager/Admin only) */}
        <div className="lg:col-span-1">
          {canManage ? (
            <AlertForm dark={dark} onSubmit={handleCreate} loading={formLoading} />
          ) : (
            <div className="rounded-2xl border bg-[#252A2E] border-[#343A40] p-5 space-y-2">
              <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
                <Lock className="w-4 h-4" /> Read-Only Alert Feed
              </div>
              <p className="text-xs text-[#9AA5B1] leading-relaxed">
                Creating or deleting organization-wide alerts requires a <span className="text-[#E8EEF2] font-semibold">manager</span> or <span className="text-[#E8EEF2] font-semibold">admin</span> role. You can view and mark alerts as read.
              </p>
            </div>
          )}
        </div>

        {/* Right: Feed */}
        <div className="lg:col-span-2 space-y-4">
          {/* Header + Filters */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <h2 className={clsx('text-base font-bold', dark ? 'text-white' : 'text-gray-900')}>Alert Feed</h2>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 bg-primary-500 text-white text-xs rounded-full font-bold">{unreadCount} unread</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <div className={clsx('flex items-center gap-1 p-1 rounded-xl', dark ? 'bg-gray-800' : 'bg-gray-100')}>
                {['all', 'unread'].map(f => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={clsx(
                      'px-3 py-1 rounded-lg text-xs font-medium capitalize transition-all',
                      filter === f
                        ? 'bg-primary-500 text-white shadow'
                        : dark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-800'
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <button
                onClick={() => fetchAlerts(filter === 'unread')}
                className={clsx('p-2 rounded-xl transition-colors border', dark ? 'border-gray-700 text-gray-400 hover:bg-gray-800' : 'border-gray-200 text-gray-500 hover:bg-gray-50')}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Alert list */}
          {loading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className={clsx('h-28 rounded-2xl animate-pulse', dark ? 'bg-gray-800' : 'bg-gray-100')} />
              ))}
            </div>
          ) : displayed.length === 0 ? (
            <div className={clsx('rounded-2xl border p-10 text-center', dark ? 'bg-gray-900 border-gray-800 text-gray-400' : 'bg-white border-gray-100 text-gray-400 shadow-sm')}>
              {filter === 'unread' ? 'No unread alerts 🎉' : 'No alerts yet. Create one on the left!'}
            </div>
          ) : (
            <div className="space-y-3">
              {displayed.map(a => (
                <AlertCard key={a.id} alert={a} dark={dark} onMarkRead={handleMarkRead} onDelete={canManage ? handleDelete : undefined} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
