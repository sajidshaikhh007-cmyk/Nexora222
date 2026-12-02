import { useEffect, useState, useCallback } from 'react'
import { Plus, Trash2, MessageSquare, ShieldCheck, Brain } from 'lucide-react'
import clsx from 'clsx'
import toast from 'react-hot-toast'
import { chatApi } from '../api/client'
import ChatWindow from '../components/Chat/ChatWindow'
import DocUpload from '../components/Chat/DocUpload'

const ACTIVE_SESSION_KEY = 'nexora-active-chat-session'

export default function ChatPage({ dark }) {
  const [sessionId, setSessionId] = useState(null)
  const [sessions, setSessions] = useState([])
  const [messages, setMessages] = useState([])
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(false)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [docLoading, setDocLoading] = useState(false)
  const [guardrailActive, setGuardrailActive] = useState(true)

  const refreshSessions = useCallback(() => {
    chatApi.listSessions()
      .then(r => {
        if (Array.isArray(r.data)) setSessions(r.data)
      })
      .catch(() => {})
  }, [])

  const loadSession = useCallback((sid) => {
    if (!sid) return
    setSessionId(sid)
    localStorage.setItem(ACTIVE_SESSION_KEY, sid)
    setMessages([])
    chatApi.getHistory(sid)
      .then(h => {
        if (Array.isArray(h.data)) setMessages(h.data)
      })
      .catch(() => {})
      .finally(() => setSessionLoading(false))
  }, [])

  // Restore saved session or create a new one on mount
  useEffect(() => {
    setSessionLoading(true)
    refreshSessions()
    const savedSid = localStorage.getItem(ACTIVE_SESSION_KEY)
    if (savedSid && !savedSid.startsWith('local-')) {
      chatApi.getHistory(savedSid)
        .then(h => {
          setSessionId(savedSid)
          setMessages(Array.isArray(h.data) ? h.data : [])
        })
        .catch(() => {
          return chatApi.createSession().then(r => {
            const sid = r.data?.session_id || r.data?.id
            setSessionId(sid)
            if (sid) localStorage.setItem(ACTIVE_SESSION_KEY, sid)
            if (typeof r.data?.guardrail_active === 'boolean') setGuardrailActive(r.data.guardrail_active)
          })
        })
        .finally(() => setSessionLoading(false))
    } else {
      chatApi.createSession()
        .then(r => {
          const sid = r.data?.session_id || r.data?.id
          setSessionId(sid)
          if (sid) localStorage.setItem(ACTIVE_SESSION_KEY, sid)
          if (typeof r.data?.guardrail_active === 'boolean') setGuardrailActive(r.data.guardrail_active)
          refreshSessions()
        })
        .catch(() => {
          const fallbackSid = 'local-' + Date.now()
          setSessionId(fallbackSid)
        })
        .finally(() => setSessionLoading(false))
    }
  }, [refreshSessions])

  const handleNewSession = () => {
    setSessionLoading(true)
    setMessages([])
    setDocs([])
    chatApi.createSession()
      .then(r => {
        const sid = r.data?.session_id || r.data?.id
        setSessionId(sid)
        if (sid) localStorage.setItem(ACTIVE_SESSION_KEY, sid)
        if (typeof r.data?.guardrail_active === 'boolean') setGuardrailActive(r.data.guardrail_active)
        refreshSessions()
      })
      .catch(() => setSessionId('local-' + Date.now()))
      .finally(() => setSessionLoading(false))
  }

  const handleSelectSession = (sid) => {
    if (sid === sessionId) return
    setSessionLoading(true)
    setDocs([])
    loadSession(sid)
  }

  const handleDeleteSession = (e, sid) => {
    e.stopPropagation()
    chatApi.deleteSession(sid)
      .then(() => {
        toast.success('Conversation deleted')
        setSessions(prev => prev.filter(s => s.session_id !== sid))
        if (sid === sessionId) {
          localStorage.removeItem(ACTIVE_SESSION_KEY)
          handleNewSession()
        }
      })
      .catch(() => toast.error('Could not delete session'))
  }

  const handleDocUpload = (fd) => {
    if (!sessionId) { toast.error('No active session'); return }
    setDocLoading(true)
    chatApi.uploadDoc(sessionId, fd)
      .then(r => {
        const doc = r.data
        setDocs(d => [...d, doc])
        toast.success(`Indexed '${doc.filename || 'document'}' (${doc.chunks_indexed} chunks)`)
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
        if (typeof data.guardrail_active === 'boolean') setGuardrailActive(data.guardrail_active)
        const assistantMsg = {
          role: 'assistant',
          message_type: data.message_type || 'AIMessage',
          content: data.answer || data.message || data.response || 'No response received.',
          sources: data.sources || [],
          retrieval_score: data.retrieval_score,
          fallback_used: data.fallback_used || false,
          guardrail_blocked: data.guardrail_blocked || false,
          source_mode: data.source_mode,
        }
        setMessages(m => [...m, assistantMsg])
        refreshSessions()
      })
      .catch(() => {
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

  const humanCount = messages.filter(m => m.role === 'user' || m.message_type === 'HumanMessage').length
  const aiCount = messages.filter(m => m.role === 'assistant' || m.message_type === 'AIMessage').length

  return (
    <div className="max-w-7xl mx-auto h-full flex gap-5" style={{ height: 'calc(100vh - 7rem)' }}>
      {/* Left Rail */}
      <div className={clsx('w-64 flex-shrink-0 rounded-2xl border flex flex-col p-3 space-y-3', dark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100 shadow-sm')}>
        <button
          onClick={handleNewSession}
          disabled={sessionLoading}
          className="flex items-center justify-center gap-2 w-full px-3 py-2.5 bg-primary-500 text-white rounded-xl text-sm font-semibold hover:bg-primary-600 transition-colors disabled:opacity-50"
        >
          <Plus className="w-4 h-4" /> New Business Chat
        </button>

        {/* Active Security & Memory Status */}
        <div className={clsx('rounded-xl p-2.5 space-y-1.5 border text-xs', dark ? 'bg-gray-800/70 border-gray-800' : 'bg-gray-50 border-gray-100')}>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" /> NeMo Guardrails
            </span>
            <span className={clsx('px-1.5 py-0.5 rounded text-[10px] font-semibold', guardrailActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400')}>
              {guardrailActive ? 'ACTIVE' : 'RULES'}
            </span>
          </div>
          <div className="flex items-center justify-between text-[#9AA5B1]">
            <span className="flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5 text-primary-400" /> LangChain Memory
            </span>
            <span className="text-[11px] font-medium text-[#CBD5E1]">
              {humanCount}H / {aiCount}AI
            </span>
          </div>
        </div>

        {/* Document Upload */}
        <div className={clsx('border-t pt-3', dark ? 'border-gray-800' : 'border-gray-100')}>
          <DocUpload
            dark={dark}
            onUpload={handleDocUpload}
            loading={docLoading}
            docs={docs}
            onRemove={(i) => setDocs(d => d.filter((_, j) => j !== i))}
          />
        </div>

        {/* Saved Conversations */}
        <div className={clsx('border-t pt-3 flex-1 overflow-y-auto space-y-1 min-h-0', dark ? 'border-gray-800' : 'border-gray-100')}>
          <p className={clsx('text-[11px] font-semibold uppercase tracking-wider px-1 mb-1.5', dark ? 'text-gray-500' : 'text-gray-400')}>
            Conversation Memory
          </p>
          {sessions.length === 0 ? (
            <p className={clsx('text-xs px-1', dark ? 'text-gray-600' : 'text-gray-400')}>
              Your business chats appear here.
            </p>
          ) : (
            sessions.map(s => {
              const active = s.session_id === sessionId
              return (
                <div
                  key={s.session_id}
                  onClick={() => handleSelectSession(s.session_id)}
                  className={clsx(
                    'group flex items-center gap-2 px-2.5 py-2 rounded-xl cursor-pointer transition-colors text-xs',
                    active
                      ? 'bg-[#10A37F]/15 text-[#E8EEF2] border border-[#10A37F]/40'
                      : dark
                        ? 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                        : 'text-gray-600 hover:bg-gray-50'
                  )}
                >
                  <MessageSquare className={clsx('w-3.5 h-3.5 flex-shrink-0', active ? 'text-[#10A37F]' : 'text-gray-500')} />
                  <div className="flex-1 min-w-0">
                    <p className="truncate font-medium">{s.title || 'New Business Chat'}</p>
                    <p className="text-[10px] text-gray-500">{s.message_count || 0} msgs</p>
                  </div>
                  <button
                    onClick={(e) => handleDeleteSession(e, s.session_id)}
                    title="Delete conversation"
                    className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400 transition-opacity p-0.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )
            })
          )}
        </div>

        {sessionId && (
          <div className={clsx('pt-2 border-t', dark ? 'border-gray-800' : 'border-gray-100')}>
            <p className={clsx('text-[11px] truncate', dark ? 'text-gray-600' : 'text-gray-400')} title={sessionId}>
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
              <p className={clsx('text-sm', dark ? 'text-gray-400' : 'text-gray-500')}>Loading conversation memory...</p>
            </div>
          </div>
        ) : (
          <ChatWindow
            messages={messages}
            onSend={handleSend}
            loading={loading}
            dark={dark}
            welcomeMode={true}
            guardrailActive={guardrailActive}
          />
        )}
      </div>
    </div>
  )
}
