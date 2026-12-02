import { useEffect, useState, useRef } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import clsx from 'clsx'
import toast from 'react-hot-toast'
import { chatApi } from '../api/client'
import ChatWindow from '../components/Chat/ChatWindow'
import DocUpload from '../components/Chat/DocUpload'

export default function ChatPage({ dark }) {
  const [sessionId, setSessionId] = useState(null)
  const [messages, setMessages] = useState([])
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(false)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [docLoading, setDocLoading] = useState(false)

  // Create session on mount
  useEffect(() => {
    setSessionLoading(true)
    chatApi.createSession()
      .then(r => {
        const sid = r.data?.session_id || r.data?.id
        setSessionId(sid)
        // Try to load history
        if (sid) {
          return chatApi.getHistory(sid).then(h => {
            if (h.data && h.data.length > 0) setMessages(h.data)
          }).catch(() => {})
        }
      })
      .catch(() => {
        // Backend not available, generate local session
        setSessionId('local-' + Date.now())
      })
      .finally(() => setSessionLoading(false))
  }, [])

  const handleNewSession = () => {
    setSessionLoading(true)
    setMessages([])
    setDocs([])
    chatApi.createSession()
      .then(r => setSessionId(r.data?.session_id || r.data?.id))
      .catch(() => setSessionId('local-' + Date.now()))
      .finally(() => setSessionLoading(false))
  }

  const handleDocUpload = (fd) => {
    if (!sessionId) { toast.error('No active session'); return }
    setDocLoading(true)
    chatApi.uploadDoc(sessionId, fd)
      .then(r => {
        const doc = r.data
        setDocs(d => [...d, doc])
        toast.success('Document uploaded!')
      })
      .catch(() => toast.error('Upload failed — backend may be offline'))
      .finally(() => setDocLoading(false))
  }

  const handleSend = (text) => {
    const userMsg = { role: 'user', message_type: 'HumanMessage', content: text }
    setMessages(m => [...m, userMsg])
    setLoading(true)

    const payload = { session_id: sessionId, message: text }
    chatApi.sendMessage(payload)
      .then(r => {
        const data = r.data
        const assistantMsg = {
          role: 'assistant',
          message_type: data.message_type || 'AIMessage',
          content: data.answer || data.message || data.response || 'No response received.',
          sources: data.sources || [],
          retrieval_score: data.retrieval_score,
          fallback_used: data.fallback_used || false,
          guardrail_blocked: data.guardrail_blocked || false,
        }
        setMessages(m => [...m, assistantMsg])
      })
      .catch(() => {
        // Fallback: show friendly error message
        setMessages(m => [...m, {
          role: 'assistant',
          message_type: 'AIMessage',
          content: '⚠️ Could not reach the backend. Make sure the Nexora API server is running on port 8000.',
          sources: [],
          fallback_used: false,
        }])
      })
      .finally(() => setLoading(false))
  }

  return (
    <div className="max-w-7xl mx-auto h-full flex gap-5" style={{ height: 'calc(100vh - 7rem)' }}>
      {/* Left Rail */}
      <div className={clsx('w-56 flex-shrink-0 rounded-2xl border flex flex-col p-3 space-y-3', dark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100 shadow-sm')}>
        <button
          onClick={handleNewSession}
          disabled={sessionLoading}
          className="flex items-center gap-2 w-full px-3 py-2 bg-primary-500 text-white rounded-xl text-sm font-semibold hover:bg-primary-600 transition-colors disabled:opacity-50"
        >
          <Plus className="w-4 h-4" /> New Session
        </button>

        <div className={clsx('border-t pt-3', dark ? 'border-gray-800' : 'border-gray-100')}>
          <DocUpload
            dark={dark}
            onUpload={handleDocUpload}
            loading={docLoading}
            docs={docs}
            onRemove={(i) => setDocs(d => d.filter((_, j) => j !== i))}
          />
        </div>

        {sessionId && (
          <div className={clsx('mt-auto pt-3 border-t', dark ? 'border-gray-800' : 'border-gray-100')}>
            <p className={clsx('text-xs truncate', dark ? 'text-gray-600' : 'text-gray-400')} title={sessionId}>
              Session: {sessionId.toString().slice(0, 12)}…
            </p>
          </div>
        )}
      </div>

      {/* Chat Area */}
      <div className={clsx('flex-1 rounded-2xl border flex flex-col overflow-hidden', dark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100 shadow-sm')}>
        {sessionLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-3">
              <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className={clsx('text-sm', dark ? 'text-gray-400' : 'text-gray-500')}>Starting session...</p>
            </div>
          </div>
        ) : (
          <ChatWindow
            messages={messages}
            onSend={handleSend}
            loading={loading}
            dark={dark}
            welcomeMode={true}
          />
        )}
      </div>
    </div>
  )
}
