import { useState } from 'react'
import { Send } from 'lucide-react'
import clsx from 'clsx'

const ALERT_TYPES = ['info', 'meeting', 'urgent', 'warning', 'task', 'announcement']
const PRIORITIES   = ['low', 'medium', 'high']
const ROLES = ['Engineering', 'HR', 'Operations', 'Sales', 'Finance', 'Design', 'Marketing', 'All']

const DEFAULT = {
  title: '', message: '', alert_type: 'info', priority: 'medium',
  target_roles: [], meeting_time: '', created_by: 'Manager',
}

export default function AlertForm({ dark, onSubmit, loading }) {
  const [form, setForm] = useState(DEFAULT)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const toggleRole = (r) => {
    set('target_roles', form.target_roles.includes(r)
      ? form.target_roles.filter(x => x !== r)
      : [...form.target_roles, r])
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({ ...form, meeting_time: form.meeting_time || undefined })
    setForm(DEFAULT)
  }

  const inputCls = clsx(
    'w-full px-3 py-2 rounded-xl border text-sm transition-colors outline-none',
    dark ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:border-primary-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-primary-400'
  )
  const labelCls = clsx('block text-xs font-semibold uppercase tracking-wide mb-1', dark ? 'text-gray-400' : 'text-gray-500')

  return (
    <form onSubmit={handleSubmit} className={clsx('rounded-2xl border p-5 space-y-4', dark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100 shadow-sm')}>
      <h3 className={clsx('text-sm font-bold', dark ? 'text-white' : 'text-gray-900')}>Create Alert</h3>

      <div>
        <label className={labelCls}>Title *</label>
        <input required value={form.title} onChange={e => set('title', e.target.value)} placeholder="Alert title..." className={inputCls} />
      </div>

      <div>
        <label className={labelCls}>Message *</label>
        <textarea required rows={3} value={form.message} onChange={e => set('message', e.target.value)} placeholder="Describe the alert..." className={clsx(inputCls, 'resize-none')} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Type</label>
          <select value={form.alert_type} onChange={e => set('alert_type', e.target.value)} className={inputCls}>
            {ALERT_TYPES.map(t => <option key={t} className="capitalize">{t}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Priority</label>
          <select value={form.priority} onChange={e => set('priority', e.target.value)} className={inputCls}>
            {PRIORITIES.map(p => <option key={p} className="capitalize">{p}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className={labelCls}>Target Roles</label>
        <div className="flex flex-wrap gap-1.5">
          {ROLES.map(r => (
            <button
              key={r}
              type="button"
              onClick={() => toggleRole(r)}
              className={clsx(
                'px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors',
                form.target_roles.includes(r)
                  ? 'bg-primary-500 text-white border-primary-500'
                  : dark ? 'border-gray-700 text-gray-400 hover:border-primary-500' : 'border-gray-200 text-gray-500 hover:border-primary-400'
              )}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {form.alert_type === 'meeting' && (
        <div>
          <label className={labelCls}>Meeting Time</label>
          <input type="datetime-local" value={form.meeting_time} onChange={e => set('meeting_time', e.target.value)} className={inputCls} />
        </div>
      )}

      <div>
        <label className={labelCls}>Created By</label>
        <input value={form.created_by} onChange={e => set('created_by', e.target.value)} placeholder="Your name" className={inputCls} />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 py-2.5 bg-primary-500 text-white rounded-xl text-sm font-semibold hover:bg-primary-600 transition-colors disabled:opacity-50"
      >
        <Send className="w-4 h-4" />
        {loading ? 'Sending...' : 'Send Alert'}
      </button>
    </form>
  )
}
