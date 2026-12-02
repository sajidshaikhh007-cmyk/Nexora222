import { useEffect, useRef, useState } from 'react'
import { Send, Loader2, Zap, MessageSquare, ShieldCheck, Brain, Sparkles } from 'lucide-react'
import clsx from 'clsx'
import MessageBubble from './MessageBubble'

const STARTER_PROMPTS = [
  'How many employees do we have in each department?',
  'Which employees prefer night shifts?',
  'Show active alerts and operational priorities',
  'Draft a quarterly workforce optimization plan',
]

const FOLLOWUP_PROMPTS = [
  'Summarize our conversation so far',
  'What did I ask first?',
  'Break that down by department',
  'Suggest next action items for management',
]

export default function ChatWindow({ messages, onSend, loading, dark, welcomeMode, guardrailActive = true }) {
  const [input, setInput] = useState('')
  const bottomRef = useRef()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleSend = () => {
    const text = input.trim()
    if (!text || loading) return
    onSend(text)
    setInput('')
  }

  const handleQuickSend = (text) => {
    if (loading) return
    onSend(text)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Top Interactive Header */}
      <div className={clsx('flex items-center justify-between px-4 py-2.5 border-b text-xs', dark ? 'border-gray-800 bg-[#191C1F]' : 'border-gray-100 bg-gray-50')}>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#10A37F] animate-pulse" />
          <span className="font-semibold text-[#E8EEF2]">Nexora Enterprise Business AI</span>
          <span className="px-2 py-0.5 rounded-full bg-[#10A37F]/15 text-[#34D399] border border-[#10A37F]/30 text-[10px] font-medium">
            Business-Only Domain
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-[#9AA5B1]">
          <span className="flex items-center gap-1">
            <Brain className="w-3.5 h-3.5 text-primary-400" />
            LangChain Memory
          </span>
          <span className="text-gray-600">•</span>
          <span className="flex items-center gap-1">
            <ShieldCheck className={clsx('w-3.5 h-3.5', guardrailActive ? 'text-emerald-400' : 'text-amber-400')} />
            NeMo Guardrail
          </span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {welcomeMode && messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4 py-8">
            <div className="w-16 h-16 bg-primary-500 rounded-2xl flex items-center justify-center shadow-lg shadow-primary-500/30">
              <Zap className="w-8 h-8 text-white" />
            </div>
            <div>
              <h2 className={clsx('text-xl font-bold', dark ? 'text-white' : 'text-gray-800')}>Nexora Enterprise AI Assistant</h2>
              <p className={clsx('text-sm mt-1 max-w-md', dark ? 'text-gray-400' : 'text-gray-500')}>
                Exclusively trained for business operations, workforce scheduling, HR, analytics, and your company documents — with full LangChain conversation memory and NeMo Guardrails security.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-lg mt-2">
              {STARTER_PROMPTS.map((s) => (
                <button
                  key={s}
                  onClick={() => handleQuickSend(s)}
                  disabled={loading}
                  className={clsx(
                    'text-left text-xs px-3.5 py-2.5 rounded-xl border transition-colors flex items-start gap-2',
                    dark ? 'border-gray-700 text-gray-300 hover:bg-gray-800 hover:border-primary-600' : 'border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-primary-300'
                  )}
                >
                  <MessageSquare className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-primary-400" />
                  <span>{s}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => <MessageBubble key={i} message={m} dark={dark} />)
        )}

        {loading && (
          <div className="flex gap-3">
            <div className={clsx('w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0', dark ? 'bg-gray-700' : 'bg-gray-200')}>
              <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
            </div>
            <div className={clsx('rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2', dark ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-100 shadow-sm')}>
              <span className="flex gap-1">
                {[0, 1, 2].map(i => (
                  <span key={i} className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </span>
              <span className={clsx('text-sm', dark ? 'text-gray-400' : 'text-gray-500')}>Checking guardrails &amp; thinking...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Interactive Quick Follow-Ups when conversation is active */}
      {messages.length > 0 && !loading && (
        <div className={clsx('px-4 pt-2 flex items-center gap-1.5 overflow-x-auto', dark ? 'bg-gray-900' : 'bg-white')}>
          <Sparkles className="w-3.5 h-3.5 text-primary-400 flex-shrink-0" />
          {FOLLOWUP_PROMPTS.map((q) => (
            <button
              key={q}
              onClick={() => handleQuickSend(q)}
              className={clsx(
                'text-[11px] whitespace-nowrap px-2.5 py-1 rounded-full border transition-colors',
                dark
                  ? 'border-gray-700 text-gray-300 hover:bg-gray-800 hover:border-[#10A37F]'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              )}
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className={clsx('border-t px-4 py-3', dark ? 'border-gray-800 bg-gray-900' : 'border-gray-100 bg-white')}>
        <div className={clsx('flex gap-2 items-end rounded-2xl border p-2', dark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200')}>
          <textarea
            rows={1}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a business, workforce, HR, or document question..."
            className={clsx(
              'flex-1 bg-transparent resize-none text-sm outline-none py-1 px-2 max-h-32',
              dark ? 'text-white placeholder-gray-500' : 'text-gray-800 placeholder-gray-400'
            )}
            style={{ scrollbarWidth: 'none' }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="flex-shrink-0 w-9 h-9 bg-primary-500 hover:bg-primary-600 disabled:opacity-40 text-white rounded-xl flex items-center justify-center transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className={clsx('text-xs text-center mt-1.5', dark ? 'text-gray-600' : 'text-gray-400')}>
          Protected by NeMo Guardrails • Business Domain Only • Press Enter to send
        </p>
      </div>
    </div>
  )
}
