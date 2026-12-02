import clsx from 'clsx'

export default function StatCard({ title, value, icon: Icon, color, bg, dark, change, loading }) {
  if (loading) {
    return (
      <div className={clsx('rounded-2xl border p-5 animate-pulse', dark ? 'bg-[#0C1926] border-[#1E3A5F]' : 'bg-white border-[#DCEAF4] shadow-sm')}>
        <div className={clsx('h-4 rounded w-24 mb-3', dark ? 'bg-[#1E3A5F]' : 'bg-[#E0F2FE]')} />
        <div className={clsx('h-8 rounded w-16 mb-2', dark ? 'bg-[#1E3A5F]' : 'bg-[#E0F2FE]')} />
        <div className={clsx('h-3 rounded w-20', dark ? 'bg-[#1E3A5F]' : 'bg-[#E0F2FE]')} />
      </div>
    )
  }

  return (
    <div
      className={clsx(
        'rounded-2xl border p-5 transition-all duration-200 hover:shadow-md animate-slide-up',
        dark ? 'bg-[#0C1926] border-[#1E3A5F] hover:border-[#0E7490]' : 'bg-white border-[#DCEAF4] shadow-sm hover:border-[#0369A1]/40'
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className={clsx('text-xs font-medium uppercase tracking-wide mb-1', dark ? 'text-gray-400' : 'text-gray-500')}>{title}</p>
          <p className={clsx('text-3xl font-bold', dark ? 'text-white' : 'text-gray-900')}>{value ?? '—'}</p>
          {change !== undefined && (
            <p className={clsx('text-xs mt-1', change >= 0 ? 'text-emerald-500' : 'text-red-400')}>
              {change >= 0 ? '↑' : '↓'} {Math.abs(change)}% from last week
            </p>
          )}
        </div>
        <div className={clsx('w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0', bg)}>
          <Icon className={clsx('w-5 h-5', color)} />
        </div>
      </div>
    </div>
  )
}
