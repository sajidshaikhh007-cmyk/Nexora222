import { useRef } from 'react'
import { Upload, FileText, X } from 'lucide-react'
import clsx from 'clsx'

export default function DocUpload({ dark, onUpload, loading, docs, onRemove }) {
  const inputRef = useRef()

  const handleChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      const fd = new FormData()
      fd.append('file', file)
      onUpload(fd)
      e.target.value = ''
    }
  }

  return (
    <div className="space-y-2">
      <input ref={inputRef} type="file" accept=".pdf,.docx,.txt,.md" className="hidden" onChange={handleChange} />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={loading}
        className={clsx(
          'w-full flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium transition-colors',
          dark
            ? 'border-gray-700 text-gray-300 hover:bg-gray-800 hover:border-primary-600'
            : 'border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-primary-300'
        )}
      >
        <Upload className="w-4 h-4 text-primary-500" />
        {loading ? 'Uploading...' : 'Upload Document'}
      </button>

      {docs && docs.length > 0 && (
        <div className="space-y-1">
          <p className={clsx('text-xs font-semibold uppercase tracking-wide px-1', dark ? 'text-gray-500' : 'text-gray-400')}>Uploaded</p>
          {docs.map((doc, i) => (
            <div key={i} className={clsx('flex items-center gap-2 px-3 py-2 rounded-xl', dark ? 'bg-gray-800' : 'bg-gray-50')}>
              <FileText className="w-3.5 h-3.5 text-primary-400 flex-shrink-0" />
              <span className={clsx('text-xs flex-1 truncate', dark ? 'text-gray-300' : 'text-gray-600')}>
                {doc.filename || doc.name || doc}
              </span>
              {onRemove && (
                <button onClick={() => onRemove(i)} className="text-gray-400 hover:text-red-400">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
