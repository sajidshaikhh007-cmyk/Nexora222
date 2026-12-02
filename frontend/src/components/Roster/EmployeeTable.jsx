import { useState } from 'react'
import { Pencil, Trash2, ChevronUp, ChevronDown } from 'lucide-react'
import clsx from 'clsx'

const SHIFT_COLORS = {
  morning: 'bg-amber-100 text-amber-700',
  afternoon: 'bg-blue-100 text-blue-700',
  night: 'bg-indigo-100 text-indigo-700',
  flexible: 'bg-emerald-100 text-emerald-700',
}

export default function EmployeeTable({ employees, dark, onEdit, onDelete, loading }) {
  const [sortKey, setSortKey] = useState('name')
  const [sortAsc, setSortAsc] = useState(true)

  const handleSort = (key) => {
    if (sortKey === key) setSortAsc(!sortAsc)
    else { setSortKey(key); setSortAsc(true) }
  }

  const sorted = [...(employees || [])].sort((a, b) => {
    const av = (a[sortKey] || '').toString().toLowerCase()
    const bv = (b[sortKey] || '').toString().toLowerCase()
    return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av)
  })

  const SortIcon = ({ col }) => sortKey === col
    ? (sortAsc ? <ChevronUp className="w-3 h-3 inline ml-1" /> : <ChevronDown className="w-3 h-3 inline ml-1" />)
    : null

  if (loading) {
    return (
      <div className={clsx('rounded-2xl border overflow-hidden', dark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100 shadow-sm')}>
        {[...Array(5)].map((_, i) => (
          <div key={i} className={clsx('h-14 border-b animate-pulse', dark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-100')} />
        ))}
      </div>
    )
  }

  if (!sorted.length) {
    return (
      <div className={clsx('rounded-2xl border p-10 text-center', dark ? 'bg-gray-900 border-gray-800 text-gray-400' : 'bg-white border-gray-100 text-gray-400 shadow-sm')}>
        No employees found. Add your first employee above.
      </div>
    )
  }

  const cols = [
    { key: 'name', label: 'Name' },
    { key: 'role', label: 'Role' },
    { key: 'department', label: 'Department' },
    { key: 'shift_preference', label: 'Shift Pref' },
    { key: 'max_hours_per_week', label: 'Max Hrs/Wk' },
    { key: 'skills', label: 'Skills' },
    { key: '_actions', label: 'Actions' },
  ]

  return (
    <div className={clsx('rounded-2xl border overflow-hidden', dark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100 shadow-sm')}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className={clsx('text-xs uppercase tracking-wider', dark ? 'bg-gray-800 text-gray-400' : 'bg-gray-50 text-gray-500')}>
              {cols.map(c => (
                <th
                  key={c.key}
                  onClick={() => c.key !== '_actions' && handleSort(c.key)}
                  className={clsx('px-4 py-3 text-left font-semibold', c.key !== '_actions' && 'cursor-pointer hover:text-primary-500')}
                >
                  {c.label}<SortIcon col={c.key} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((emp, i) => (
              <tr
                key={emp.id || i}
                className={clsx(
                  'border-t transition-colors',
                  dark ? 'border-gray-800 hover:bg-gray-800/60' : 'border-gray-100 hover:bg-gray-50'
                )}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-primary-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                      {(emp.name || '?')[0].toUpperCase()}
                    </div>
                    <span className={clsx('font-medium', dark ? 'text-white' : 'text-gray-800')}>{emp.name}</span>
                  </div>
                </td>
                <td className={clsx('px-4 py-3', dark ? 'text-gray-300' : 'text-gray-600')}>{emp.role}</td>
                <td className={clsx('px-4 py-3', dark ? 'text-gray-300' : 'text-gray-600')}>{emp.department}</td>
                <td className="px-4 py-3">
                  <span className={clsx('text-xs px-2 py-1 rounded-full font-medium capitalize', SHIFT_COLORS[emp.shift_preference] || 'bg-gray-100 text-gray-600')}>
                    {emp.shift_preference || 'flexible'}
                  </span>
                </td>
                <td className={clsx('px-4 py-3 text-center', dark ? 'text-gray-300' : 'text-gray-600')}>{emp.max_hours_per_week || 40}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {(emp.skills || []).slice(0, 3).map((s, j) => (
                      <span key={j} className="text-xs bg-primary-50 text-primary-700 px-2 py-0.5 rounded-full font-medium">{s}</span>
                    ))}
                    {(emp.skills || []).length > 3 && (
                      <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">+{emp.skills.length - 3}</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  {(onEdit || onDelete) ? (
                    <div className="flex items-center gap-1">
                      {onEdit && (
                        <button
                          onClick={() => onEdit(emp)}
                          className={clsx('p-1.5 rounded-lg transition-colors', dark ? 'hover:bg-gray-700 text-gray-400 hover:text-blue-400' : 'hover:bg-blue-50 text-gray-400 hover:text-blue-500')}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => onDelete(emp.id)}
                          className={clsx('p-1.5 rounded-lg transition-colors', dark ? 'hover:bg-gray-700 text-gray-400 hover:text-red-400' : 'hover:bg-red-50 text-gray-400 hover:text-red-500')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-gray-500">View only</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
