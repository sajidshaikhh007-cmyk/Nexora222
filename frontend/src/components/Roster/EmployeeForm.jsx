import { useState, useEffect } from 'react'
import { X, Plus } from 'lucide-react'
import clsx from 'clsx'

const DEPARTMENTS = ['Engineering', 'HR', 'Operations', 'Sales', 'Finance', 'Design', 'Marketing']
const SHIFTS = ['morning', 'afternoon', 'night', 'flexible']
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

const DEFAULT_FORM = {
  name: '', role: '', department: 'Engineering', email: '', phone: '',
  shift_preference: 'flexible', max_hours_per_week: 40,
  skills: [], availability: ['monday','tuesday','wednesday','thursday','friday'],
}

export default function EmployeeForm({ employee, dark, onSubmit, onClose, loading }) {
  const [form, setForm] = useState(DEFAULT_FORM)
  const [skillInput, setSkillInput] = useState('')

  useEffect(() => {
    if (employee) {
      let avail = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
      if (Array.isArray(employee.availability)) {
        avail = employee.availability.map((d) => String(d).toLowerCase())
      } else if (employee.availability && typeof employee.availability === 'object') {
        avail = Object.entries(employee.availability)
          .filter(([, v]) => Boolean(v))
          .map(([k]) => k.toLowerCase())
      }
      setForm({ ...DEFAULT_FORM, ...employee, skills: employee.skills || [], availability: avail })
    } else {
      setForm(DEFAULT_FORM)
    }
    setSkillInput('')
  }, [employee])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const addSkill = () => {
    const s = skillInput.trim()
    if (s && !form.skills.includes(s)) set('skills', [...form.skills, s])
    setSkillInput('')
  }

  const removeSkill = (s) => set('skills', form.skills.filter(x => x !== s))

  const toggleDay = (d) => {
    set('availability', form.availability.includes(d)
      ? form.availability.filter(x => x !== d)
      : [...form.availability, d])
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const availabilityDict = {}
    DAYS.forEach((d) => {
      const cap = d.charAt(0).toUpperCase() + d.slice(1)
      availabilityDict[cap] = form.availability.includes(d)
    })
    onSubmit({
      name: form.name.trim(),
      role: form.role.trim(),
      department: form.department,
      email: (form.email || '').trim(),
      phone: (form.phone || '').trim(),
      shift_preference: form.shift_preference,
      max_hours_per_week: Number(form.max_hours_per_week) || 40,
      skills: form.skills || [],
      availability: availabilityDict,
    })
  }

  const inputCls = clsx(
    'w-full px-3 py-2 rounded-xl border text-sm transition-colors outline-none',
    dark
      ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:border-primary-500'
      : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-primary-400'
  )

  const labelCls = clsx('block text-xs font-semibold uppercase tracking-wide mb-1', dark ? 'text-gray-400' : 'text-gray-500')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className={clsx('w-full max-w-2xl rounded-2xl shadow-2xl max-h-[90vh] flex flex-col', dark ? 'bg-gray-900 border border-gray-800' : 'bg-white')}>
        <div className={clsx('flex items-center justify-between px-6 py-4 border-b', dark ? 'border-gray-800' : 'border-gray-100')}>
          <h2 className={clsx('text-lg font-bold', dark ? 'text-white' : 'text-gray-900')}>
            {employee ? 'Edit Employee' : 'Add Employee'}
          </h2>
          <button onClick={onClose} className={clsx('p-2 rounded-lg', dark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500')}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Full Name *</label>
              <input required value={form.name} onChange={e => set('name', e.target.value)} placeholder="John Doe" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Role *</label>
              <input required value={form.role} onChange={e => set('role', e.target.value)} placeholder="Software Engineer" className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Department</label>
              <select value={form.department} onChange={e => set('department', e.target.value)} className={inputCls}>
                {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Shift Preference</label>
              <select value={form.shift_preference} onChange={e => set('shift_preference', e.target.value)} className={inputCls}>
                {SHIFTS.map(s => <option key={s} className="capitalize">{s}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Email</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="john@company.com" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+1 555 0000" className={inputCls} />
            </div>
          </div>

          <div>
            <label className={labelCls}>Max Hours / Week: <span className="text-primary-500">{form.max_hours_per_week}h</span></label>
            <input
              type="range" min="10" max="60" step="5"
              value={form.max_hours_per_week}
              onChange={e => set('max_hours_per_week', Number(e.target.value))}
              className="w-full accent-primary-500"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1"><span>10h</span><span>60h</span></div>
          </div>

          <div>
            <label className={labelCls}>Skills</label>
            <div className="flex gap-2 mb-2">
              <input
                value={skillInput}
                onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill() } }}
                placeholder="Type skill, press Enter"
                className={clsx(inputCls, 'flex-1')}
              />
              <button type="button" onClick={addSkill} className="px-3 py-2 bg-primary-500 text-white rounded-xl hover:bg-primary-600 transition-colors">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {form.skills.map(s => (
                <span key={s} className="flex items-center gap-1 text-xs bg-primary-100 text-primary-700 px-2 py-1 rounded-full">
                  {s}
                  <button type="button" onClick={() => removeSkill(s)} className="hover:text-primary-900">×</button>
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>Availability</label>
            <div className="flex gap-2 flex-wrap">
              {DAYS.map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={clsx(
                    'px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors border',
                    form.availability.includes(d)
                      ? 'bg-primary-500 text-white border-primary-500'
                      : dark ? 'border-gray-700 text-gray-400 hover:border-primary-500' : 'border-gray-200 text-gray-500 hover:border-primary-400'
                  )}
                >
                  {d.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>
        </form>

        <div className={clsx('flex justify-end gap-3 px-6 py-4 border-t', dark ? 'border-gray-800' : 'border-gray-100')}>
          <button type="button" onClick={onClose} className={clsx('px-4 py-2 rounded-xl text-sm font-medium', dark ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')}>
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-2 bg-primary-500 text-white rounded-xl text-sm font-semibold hover:bg-primary-600 transition-colors disabled:opacity-50"
          >
            {loading ? 'Saving...' : employee ? 'Update Employee' : 'Add Employee'}
          </button>
        </div>
      </div>
    </div>
  )
}
