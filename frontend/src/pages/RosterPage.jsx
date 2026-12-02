import { useEffect, useState } from 'react'
import { Plus, Upload, RefreshCw, Users, CalendarRange, List, Lock } from 'lucide-react'
import clsx from 'clsx'
import toast from 'react-hot-toast'
import { employeesApi, rosterApi } from '../api/client'
import { useAuth } from '../context/AuthContext'
import EmployeeTable from '../components/Roster/EmployeeTable'
import EmployeeForm from '../components/Roster/EmployeeForm'
import UploadModal from '../components/Roster/UploadModal'
import RosterCalendar from '../components/Roster/RosterCalendar'
import { format } from 'date-fns'

const TABS = [
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'generate', label: 'Generate Roster', icon: CalendarRange },
  { id: 'schedules', label: 'Schedules', icon: List },
]

export default function RosterPage({ dark }) {
  const { hasRole } = useAuth()
  const canManage = hasRole('admin', 'manager')
  const [tab, setTab] = useState('employees')

  // Employees state
  const [employees, setEmployees] = useState([])
  const [empLoading, setEmpLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editEmp, setEditEmp] = useState(null)
  const [formLoading, setFormLoading] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [uploadLoading, setUploadLoading] = useState(false)

  // Generate Roster state
  const [genForm, setGenForm] = useState({
    week_start: format(new Date(), 'yyyy-MM-dd'),
    employees_per_day: 5,
    min_hours: 20,
    max_hours: 40,
  })
  const [generating, setGenerating] = useState(false)
  const [rosterResult, setRosterResult] = useState(null)

  // Schedules state
  const [weeks, setWeeks] = useState([])
  const [selWeek, setSelWeek] = useState('')
  const [schedules, setSchedules] = useState([])
  const [schedLoading, setSchedLoading] = useState(false)

  // Fetch employees
  const fetchEmployees = () => {
    setEmpLoading(true)
    employeesApi.getAll()
      .then(r => setEmployees(r.data))
      .catch(() => setEmployees([]))
      .finally(() => setEmpLoading(false))
  }

  useEffect(() => { fetchEmployees() }, [])

  // Fetch weeks when schedule tab selected
  useEffect(() => {
    if (tab === 'schedules') {
      rosterApi.getWeeks()
        .then(r => {
          const ws = r.data || []
          setWeeks(ws)
          if (ws.length > 0) setSelWeek(ws[0])
        })
        .catch(() => setWeeks([]))
    }
  }, [tab])

  // Fetch schedules when week selected
  useEffect(() => {
    if (selWeek) {
      setSchedLoading(true)
      rosterApi.getSchedules(selWeek)
        .then(r => setSchedules(r.data || []))
        .catch(() => setSchedules([]))
        .finally(() => setSchedLoading(false))
    }
  }, [selWeek])

  // Employee CRUD
  const handleFormSubmit = (data) => {
    setFormLoading(true)
    const promise = editEmp
      ? employeesApi.update(editEmp.id, data)
      : employeesApi.create(data)
    promise
      .then(() => {
        toast.success(editEmp ? 'Employee updated!' : 'Employee added!')
        setShowForm(false)
        setEditEmp(null)
        fetchEmployees()
      })
      .catch((err) => {
        const msg = err?.response?.data?.detail || 'Failed to save employee — ensure backend is running on port 8000'
        toast.error(typeof msg === 'string' ? msg : 'Failed to save employee')
      })
      .finally(() => setFormLoading(false))
  }

  const handleDelete = (id) => {
    if (!window.confirm('Delete this employee?')) return
    employeesApi.delete(id)
      .then(() => { toast.success('Employee deleted'); fetchEmployees() })
      .catch(() => toast.error('Failed to delete'))
  }

  const handleUpload = (fd) => {
    setUploadLoading(true)
    employeesApi.upload(fd)
      .then(r => {
        toast.success(`Uploaded ${r.data?.count || ''} employees!`)
        setShowUpload(false)
        fetchEmployees()
      })
      .catch(() => toast.error('Upload failed'))
      .finally(() => setUploadLoading(false))
  }

  // Generate Roster
  const handleGenerate = () => {
    setGenerating(true)
    rosterApi.generate(genForm)
      .then(r => {
        setRosterResult(r.data)
        toast.success('Roster generated!')
      })
      .catch(() => toast.error('Generation failed — check backend connection'))
      .finally(() => setGenerating(false))
  }

  const inputCls = clsx(
    'px-3 py-2 rounded-xl border text-sm outline-none transition-colors',
    dark ? 'bg-gray-800 border-gray-700 text-white focus:border-primary-500' : 'bg-white border-gray-200 text-gray-900 focus:border-primary-400'
  )

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Tabs */}
      <div className={clsx('flex items-center gap-1 p-1 rounded-2xl w-fit', dark ? 'bg-gray-800' : 'bg-gray-100')}>
        {TABS.map(t => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={clsx(
                'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all',
                tab === t.id
                  ? 'bg-primary-500 text-white shadow'
                  : dark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-800'
              )}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* Tab: Employees */}
      {tab === 'employees' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className={clsx('text-lg font-bold', dark ? 'text-white' : 'text-gray-900')}>
              Employees <span className={clsx('text-sm font-normal ml-1', dark ? 'text-gray-400' : 'text-gray-500')}>({employees.length} total)</span>
            </h2>
            <div className="flex gap-2">
              {canManage ? (
                <>
                  <button
                    onClick={() => { setEditEmp(null); setShowForm(true) }}
                    className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-xl text-sm font-semibold hover:bg-primary-600 transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Add Employee
                  </button>
                  <button
                    onClick={() => setShowUpload(true)}
                    className={clsx('flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors border', dark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : 'border-gray-200 text-gray-600 hover:bg-gray-50')}
                  >
                    <Upload className="w-4 h-4" /> Upload CSV/JSON
                  </button>
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
                  <Lock className="w-3.5 h-3.5" /> Read-only view (Manager/Admin required to modify)
                </span>
              )}
              <button
                onClick={fetchEmployees}
                className={clsx('p-2 rounded-xl transition-colors border', dark ? 'border-gray-700 text-gray-400 hover:bg-gray-800' : 'border-gray-200 text-gray-500 hover:bg-gray-50')}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
          <EmployeeTable
            employees={employees}
            dark={dark}
            loading={empLoading}
            onEdit={canManage ? (e) => { setEditEmp(e); setShowForm(true) } : undefined}
            onDelete={canManage ? handleDelete : undefined}
          />
        </div>
      )}

      {/* Tab: Generate Roster */}
      {tab === 'generate' && (
        <div className="space-y-5">
          <div className={clsx('rounded-2xl border p-5 space-y-5', dark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100 shadow-sm')}>
            <h2 className={clsx('text-base font-bold', dark ? 'text-white' : 'text-gray-900')}>Roster Configuration</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={clsx('block text-xs font-semibold uppercase tracking-wide mb-1', dark ? 'text-gray-400' : 'text-gray-500')}>Week Start</label>
                <input
                  type="date"
                  value={genForm.week_start}
                  onChange={e => setGenForm(f => ({ ...f, week_start: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={clsx('block text-xs font-semibold uppercase tracking-wide mb-1', dark ? 'text-gray-400' : 'text-gray-500')}>
                  Employees/Day: <span className="text-primary-500">{genForm.employees_per_day}</span>
                </label>
                <input
                  type="range" min="1" max="20"
                  value={genForm.employees_per_day}
                  onChange={e => setGenForm(f => ({ ...f, employees_per_day: Number(e.target.value) }))}
                  className="w-full accent-primary-500 mt-1"
                />
              </div>
              <div>
                <label className={clsx('block text-xs font-semibold uppercase tracking-wide mb-1', dark ? 'text-gray-400' : 'text-gray-500')}>
                  Min Hours: <span className="text-primary-500">{genForm.min_hours}h</span>
                </label>
                <input
                  type="range" min="4" max="40" step="4"
                  value={genForm.min_hours}
                  onChange={e => setGenForm(f => ({ ...f, min_hours: Number(e.target.value) }))}
                  className="w-full accent-primary-500 mt-1"
                />
              </div>
              <div>
                <label className={clsx('block text-xs font-semibold uppercase tracking-wide mb-1', dark ? 'text-gray-400' : 'text-gray-500')}>
                  Max Hours: <span className="text-primary-500">{genForm.max_hours}h</span>
                </label>
                <input
                  type="range" min="20" max="60" step="4"
                  value={genForm.max_hours}
                  onChange={e => setGenForm(f => ({ ...f, max_hours: Number(e.target.value) }))}
                  className="w-full accent-primary-500 mt-1"
                />
              </div>
            </div>
            <button
              onClick={handleGenerate}
              disabled={generating || !canManage}
              className="flex items-center gap-2 px-6 py-2.5 bg-primary-500 text-white rounded-xl text-sm font-semibold hover:bg-primary-600 transition-colors disabled:opacity-50"
            >
              {canManage ? <CalendarRange className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              {!canManage ? 'Manager / Admin Required to Generate' : generating ? 'Generating...' : 'Generate Roster'}
            </button>
          </div>

          {rosterResult && (
            <div className="space-y-4 animate-slide-up">
              {/* Stats */}
              {rosterResult.stats && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {Object.entries(rosterResult.stats).map(([k, v]) => (
                    <div key={k} className={clsx('rounded-2xl border p-4', dark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100 shadow-sm')}>
                      <p className={clsx('text-xs uppercase tracking-wide mb-1', dark ? 'text-gray-400' : 'text-gray-500')}>{k.replace(/_/g, ' ')}</p>
                      <p className={clsx('text-2xl font-bold', dark ? 'text-white' : 'text-gray-900')}>{v}</p>
                    </div>
                  ))}
                </div>
              )}
              <RosterCalendar
                schedules={rosterResult.schedules || rosterResult}
                weekStart={genForm.week_start}
                dark={dark}
              />
            </div>
          )}
        </div>
      )}

      {/* Tab: Schedules */}
      {tab === 'schedules' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className={clsx('text-sm font-medium', dark ? 'text-gray-300' : 'text-gray-600')}>Week:</label>
            <select
              value={selWeek}
              onChange={e => setSelWeek(e.target.value)}
              className={clsx(inputCls)}
            >
              {weeks.length === 0 && <option value="">No weeks available</option>}
              {weeks.map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>
          {schedLoading ? (
            <div className={clsx('h-64 rounded-2xl animate-pulse', dark ? 'bg-gray-800' : 'bg-gray-100')} />
          ) : (
            <RosterCalendar schedules={schedules} weekStart={selWeek} dark={dark} />
          )}
        </div>
      )}

      {/* Modals */}
      {showForm && (
        <EmployeeForm
          employee={editEmp}
          dark={dark}
          onSubmit={handleFormSubmit}
          onClose={() => { setShowForm(false); setEditEmp(null) }}
          loading={formLoading}
        />
      )}
      {showUpload && (
        <UploadModal dark={dark} onUpload={handleUpload} onClose={() => setShowUpload(false)} loading={uploadLoading} />
      )}
    </div>
  )
}
