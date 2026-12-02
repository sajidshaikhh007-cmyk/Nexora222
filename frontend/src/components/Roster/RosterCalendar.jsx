import clsx from 'clsx'
import { format, addDays, parseISO } from 'date-fns'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const SHIFT_STYLES = {
  morning:   'bg-amber-50 border-amber-200 text-amber-800',
  afternoon: 'bg-blue-50 border-blue-200 text-blue-800',
  night:     'bg-indigo-50 border-indigo-200 text-indigo-800',
  flexible:  'bg-emerald-50 border-emerald-200 text-emerald-800',
}

const SHIFT_TIMES = {
  morning: '07:00–15:00',
  afternoon: '15:00–23:00',
  night: '23:00–07:00',
  flexible: 'Flex',
}

export default function RosterCalendar({ schedules, weekStart, dark }) {
  if (!schedules || schedules.length === 0) {
    return (
      <div className={clsx('rounded-2xl border p-10 text-center', dark ? 'bg-gray-900 border-gray-800 text-gray-400' : 'bg-white border-gray-100 text-gray-400 shadow-sm')}>
        No schedules generated yet.
      </div>
    )
  }

  // Group by day_of_week
  const byDay = {}
  DAYS.forEach((_, i) => { byDay[i] = [] })
  schedules.forEach(s => {
    const idx = s.day_of_week !== undefined ? s.day_of_week : 0
    if (byDay[idx]) byDay[idx].push(s)
  })

  const startDate = weekStart ? parseISO(weekStart) : new Date()

  return (
    <div className={clsx('rounded-2xl border overflow-hidden', dark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100 shadow-sm')}>
      <div className="grid grid-cols-7 min-h-64">
        {DAYS.map((day, i) => (
          <div key={day} className={clsx('border-r last:border-r-0 flex flex-col', dark ? 'border-gray-800' : 'border-gray-100')}>
            {/* Header */}
            <div className={clsx('px-3 py-2 border-b text-center', dark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-100')}>
              <p className={clsx('text-xs font-bold uppercase', dark ? 'text-gray-300' : 'text-gray-600')}>{day}</p>
              <p className={clsx('text-xs mt-0.5', dark ? 'text-gray-500' : 'text-gray-400')}>
                {format(addDays(startDate, i), 'MMM d')}
              </p>
            </div>
            {/* Employees */}
            <div className="p-1.5 space-y-1 flex-1">
              {byDay[i].map((s, j) => (
                <div
                  key={j}
                  className={clsx(
                    'rounded-lg border p-1.5 text-xs',
                    dark
                      ? 'bg-primary-900/40 border-primary-800 text-primary-200'
                      : SHIFT_STYLES[s.shift_type] || 'bg-primary-50 border-primary-200 text-primary-800'
                  )}
                >
                  <p className="font-semibold truncate">{s.employee_name || s.name}</p>
                  <p className="opacity-70 truncate">{s.role}</p>
                  <p className="opacity-60">{SHIFT_TIMES[s.shift_type] || s.shift_type}</p>
                </div>
              ))}
              {byDay[i].length === 0 && (
                <div className={clsx('text-xs text-center py-3', dark ? 'text-gray-600' : 'text-gray-300')}>—</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
