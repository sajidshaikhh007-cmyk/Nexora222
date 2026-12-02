import { formatDistanceToNow } from 'date-fns'
import { Trash2, CheckCheck, Calendar, Zap, Info, AlertTriangle, CheckSquare } from 'lucide-react'
import clsx from 'clsx'

const TYPE_CONFIG = {
  meeting:      { icon: Calendar, border: 'border-l-blue-400',  badge: 'bg-blue-100 text-blue-700',   label: 'Meeting' },
  urgent:       { icon: Zap,      border: 'border-l-red-400',   badge: 'bg-red-100 text-red-700',     label: 'Urgent' },
  info:         { icon: Info,     border: 'border-l-indigo-400', badge: 'bg-indigo-100 text-indigo-700', label: 'Info' },
  announcement: { icon: Info,     border: 'border-l-indigo-400', badge: 'bg-indigo-100 text-indigo-700', label: 'Announcement' },
  warning:      { icon: AlertTriangle, border: 'border-l-amber-400', badge: 'bg-amber-100 text-amber-700', label: 'Warning' },
  task:         { icon: CheckSquare,   border: 'border-l-emerald-400', badge: 'bg-emerald-100 text-emerald-700', label: 'Task' },
}

const PRIORITY_BADGE = {
  high:   'bg-red-100 text-red-600',
  medium: 'bg-amber-100 text-amber-600',
  low:    'bg-gray-100 text-gray-500',
}

export default function AlertCard({ alert, dark, onMarkRead, onDelete }) {
  const cfg = TYPE_CONFIG[alert.alert_type] || TYPE_CONFIG.info
  const Icon = cfg.icon

  let timeStr = ''
  try {
    timeStr = formatDistanceToNow(new Date(alert.created_at || Date.now()), { addSuffix: true })
  } catch { timeStr = 'just now' }

  return (
    <div className={clsx(
      'rounded-2xl border border-l-4 p-4 transition-all duration-200',
      cfg.border,
      alert.is_read ? 'opacity-60' : '',
      dark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100 shadow-sm'
    )}>
      <div className="flex items-start gap-3">
        <div className={clsx('w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5', cfg.badge)}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className={clsx('font-semibold text-sm', dark ? 'text-white' : 'text-gray-900')}>{alert.title}</h3>
              {!alert.is_read && <span className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0" />}
            </div>
            <span className={clsx('text-xs', dark ? 'text-gray-500' : 'text-gray-400')}>{timeStr}</span>
          </div>
          <p className={clsx('text-sm mb-2 leading-relaxed', dark ? 'text-gray-400' : 'text-gray-600')}>{alert.message}</p>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={clsx('text-xs px-2 py-0.5 rounded-full font-medium', cfg.badge)}>{cfg.label}</span>
            {alert.priority && (
              <span className={clsx('text-xs px-2 py-0.5 rounded-full font-medium capitalize', PRIORITY_BADGE[alert.priority] || PRIORITY_BADGE.low)}>
                {alert.priority}
              </span>
            )}
            {alert.ai_type && (
              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-purple-100 text-purple-700">
                AI: {alert.ai_type}
                {alert.ai_confidence !== undefined && ` | ${Math.round(alert.ai_confidence * 100)}% conf`}
              </span>
            )}
            {alert.target_roles && alert.target_roles.length > 0 && (
              <span className={clsx('text-xs', dark ? 'text-gray-500' : 'text-gray-400')}>→ {alert.target_roles.join(', ')}</span>
            )}
          </div>
          {alert.meeting_time && (
            <p className={clsx('text-xs mt-1.5 flex items-center gap-1', dark ? 'text-blue-400' : 'text-blue-600')}>
              <Calendar className="w-3 h-3" /> {new Date(alert.meeting_time).toLocaleString()}
            </p>
          )}
        </div>
      </div>
      <div className="flex gap-2 mt-3 justify-end">
        {!alert.is_read && (
          <button
            onClick={() => onMarkRead(alert.id)}
            className={clsx('flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors', dark ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')}
          >
            <CheckCheck className="w-3.5 h-3.5" /> Mark Read
          </button>
        )}
        {onDelete && (
          <button
            onClick={() => onDelete(alert.id)}
            className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg font-medium bg-red-50 text-red-500 hover:bg-red-100 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        )}
      </div>
    </div>
  )
}
