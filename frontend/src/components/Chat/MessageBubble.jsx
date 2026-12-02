import clsx from 'clsx'
import { Bot, User, ShieldAlert } from 'lucide-react'

export default function MessageBubble({ message, dark }) {
  const isUser = message.role === 'user' || message.message_type === 'HumanMessage'
  const roleLabel = isUser ? 'HumanMessage' : 'AIMessage'

  return (
    <div className={clsx('flex gap-3 animate-slide-up', isUser ? 'flex-row-reverse' : 'flex-row')}>
      {/* Avatar */}
      <div className={clsx(
        'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 border',
        isUser
          ? 'bg-[#10A37F] border-[#10A37F]'
          : message.guardrail_blocked
            ? 'bg-amber-950/60 border-amber-500/40'
            : 'bg-[#191C1F] border-[#343A40]'
      )}>
        {isUser
          ? <User className="w-4 h-4 text-white" />
          : message.guardrail_blocked
            ? <ShieldAlert className="w-4 h-4 text-amber-400" />
            : <Bot className="w-4 h-4 text-[#10A37F]" />
        }
      </div>

      {/* Bubble */}
      <div className={clsx('max-w-[75%] space-y-1.5', isUser ? 'items-end' : 'items-start', 'flex flex-col')}>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9AA5B1] px-1">
          {roleLabel}
        </span>
        <div className={clsx(
          'rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap',
          isUser
            ? 'bg-[#10A37F] text-white rounded-tr-sm'
            : message.guardrail_blocked
              ? 'bg-amber-950/30 text-[#E8EEF2] rounded-tl-sm border border-amber-500/40'
              : dark
                ? 'bg-[#191C1F] text-[#E8EEF2] rounded-tl-sm border border-[#343A40]'
                : 'bg-white text-gray-800 rounded-tl-sm border border-gray-100 shadow-sm'
        )}>
          {message.content}
        </div>

        {/* Meta badges for assistant */}
        {!isUser && (
          <div className="flex flex-wrap gap-1.5">
            {message.guardrail_blocked && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium">
                🛡️ NeMo Guardrail
              </span>
            )}
            {!message.guardrail_blocked && message.fallback_used && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 font-medium">
                🌐 Web Fallback
              </span>
            )}
            {!message.guardrail_blocked && !message.fallback_used && message.role === 'assistant' && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#10A37F]/20 text-[#34D399] border border-[#10A37F]/30 font-medium">
                📄 From Documents
              </span>
            )}
            {!message.guardrail_blocked && message.retrieval_score !== undefined && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#252A2E] text-[#9AA5B1] border border-[#343A40] font-medium">
                Score: {(message.retrieval_score * 100).toFixed(0)}%
              </span>
            )}
            {message.sources && message.sources.length > 0 && message.sources.map((s, i) => (
              <span key={i} className="text-xs px-2 py-0.5 rounded-full font-medium bg-[#252A2E] text-[#CBD5E1] border border-[#343A40]">
                📎 {typeof s === 'string' ? s : s.filename || s.name || 'Source'}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
