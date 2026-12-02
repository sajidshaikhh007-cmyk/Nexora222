import { useState, useRef } from 'react'
import { X, Upload, FileText } from 'lucide-react'
import clsx from 'clsx'
import toast from 'react-hot-toast'

export default function UploadModal({ dark, onUpload, onClose, loading }) {
  const [file, setFile] = useState(null)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef()

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) setFile(f)
  }

  const handleSubmit = () => {
    if (!file) { toast.error('Please select a file'); return }
    const fd = new FormData()
    fd.append('file', file)
    onUpload(fd)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className={clsx('w-full max-w-md rounded-2xl shadow-2xl', dark ? 'bg-gray-900 border border-gray-800' : 'bg-white')}>
        <div className={clsx('flex items-center justify-between px-6 py-4 border-b', dark ? 'border-gray-800' : 'border-gray-100')}>
          <h2 className={clsx('text-lg font-bold', dark ? 'text-white' : 'text-gray-900')}>Upload Employees</h2>
          <button onClick={onClose} className={clsx('p-2 rounded-lg', dark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500')}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={clsx(
              'border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-colors',
              dragging ? 'border-primary-400 bg-primary-50' : dark ? 'border-gray-700 hover:border-primary-600' : 'border-gray-200 hover:border-primary-300'
            )}
          >
            <input ref={inputRef} type="file" accept=".csv,.json" className="hidden" onChange={e => setFile(e.target.files[0])} />
            <Upload className={clsx('w-10 h-10 mx-auto mb-3', dark ? 'text-gray-500' : 'text-gray-300')} />
            <p className={clsx('font-medium', dark ? 'text-gray-300' : 'text-gray-600')}>Drop file here or click to browse</p>
            <p className={clsx('text-xs mt-1', dark ? 'text-gray-500' : 'text-gray-400')}>Supports .csv and .json</p>
          </div>

          {file && (
            <div className={clsx('flex items-center gap-3 p-3 rounded-xl border', dark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-100')}>
              <FileText className="w-5 h-5 text-primary-500" />
              <div className="flex-1 min-w-0">
                <p className={clsx('text-sm font-medium truncate', dark ? 'text-white' : 'text-gray-800')}>{file.name}</p>
                <p className={clsx('text-xs', dark ? 'text-gray-400' : 'text-gray-500')}>{(file.size / 1024).toFixed(1)} KB</p>
              </div>
              <button onClick={() => setFile(null)} className="text-gray-400 hover:text-red-400"><X className="w-4 h-4" /></button>
            </div>
          )}

          <div className={clsx('p-3 rounded-xl text-xs', dark ? 'bg-gray-800 text-gray-400' : 'bg-blue-50 text-blue-700')}>
            <strong>CSV columns:</strong> name, role, department, email, phone, shift_preference, max_hours_per_week, skills (comma-separated)
          </div>
        </div>

        <div className={clsx('flex justify-end gap-3 px-6 py-4 border-t', dark ? 'border-gray-800' : 'border-gray-100')}>
          <button onClick={onClose} className={clsx('px-4 py-2 rounded-xl text-sm font-medium', dark ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')}>
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!file || loading}
            className="px-6 py-2 bg-primary-500 text-white rounded-xl text-sm font-semibold hover:bg-primary-600 transition-colors disabled:opacity-50"
          >
            {loading ? 'Uploading...' : 'Upload'}
          </button>
        </div>
      </div>
    </div>
  )
}
