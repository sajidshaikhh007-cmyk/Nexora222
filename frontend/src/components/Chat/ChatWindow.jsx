import { useEffect, useRef, useState } from 'react'
import { Send, Loader2, Zap, MessageSquare } from 'lucide-react'
import clsx from 'clsx'
import MessageBubble from './MessageBubble'

export default function ChatWindow({ messages, onSend, loading, dark, welcomeMode }) {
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

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {welcomeMode && messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4 py-10">
            <div className="w-16 h-16 bg-primary-500 rounded-2xl flex items-center justify-center shadow-lg shadow-primary-500/30">
              <Zap className="w-8 h-8 text-white" />
            </div>
            <div>
              <h2 className={clsx('text-xl font-bold', dark ? 'text-white' : 'text-gray-800')}>Nexora AI Assistant</h2>
              <p className={clsx('text-sm mt-1 max-w-sm', dark ? 'text-gray-400' : 'text-gray-500')}>
                Ask questions about your workforce, schedules, HR policies, or upload documents to get insights.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 w-full max-w-xs mt-2">
              {[
                'Who worked the most overtime this week?',
                'Show me understaffed departments',
                'What are the HR policies on leave?',
              ].map((s) => (
                <button
                  key={s}
                  onClick={() => { setInput(s) }}
                  className={clsx(
                    'text-left text-sm px-4 py-2.5 rounded-xl border transition-colors',
                    dark ? 'border-gray-700 text-gray-300 hover:bg-gray-800 hover:border-primary-600' : 'border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-primary-300'
                  )}
                >
                  <MessageSquare className="w-3.5 h-3.5 inline mr-2 text-primary-400" />
                  {s}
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
              <span className={clsx('text-sm', dark ? 'text-gray-400' : 'text-gray-500')}>Thinking...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className={clsx('border-t px-4 py-3', dark ? 'border-gray-800 bg-gray-900' : 'border-gray-100 bg-white')}>
        <div className={clsx('flex gap-2 items-end rounded-2xl border p-2', dark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200')}>
          <textarea
            rows={1}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything about your workforce..."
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
        <p className={clsx('text-xs text-center mt-1.5', dark ? 'text-gray-600' : 'text-gray-400')}>Press Enter to send, Shift+Enter for new line</p>
      </div>
    </div>
  )
}
