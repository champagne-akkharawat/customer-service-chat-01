import type { Message } from '@/types/message';
import { formatRelativeTime } from '@/lib/utils/time';

interface MessageBubbleProps {
  message: { itemType: 'message' } & Message;
}

/**
 * Renders a single chat message bubble.
 * - Customer messages: white bg with border, left-aligned.
 * - Agent messages: indigo-600 bg, right-aligned.
 */
export function MessageBubble({ message }: MessageBubbleProps) {
  const isAgent = message.senderType === 'agent';

  return (
    <div className={`flex flex-col ${isAgent ? 'items-end' : 'items-start'}`}>
      {/* Sender name (customers only) */}
      {!isAgent && (
        <span className="mb-1 ml-1 text-[11px] font-medium text-slate-500">
          {message.senderName}
        </span>
      )}

      {/* Bubble */}
      <div
        className={`max-w-[70%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
          isAgent
            ? 'bg-indigo-600 text-white'
            : 'border border-slate-200 bg-white text-slate-900'
        }`}
      >
        {message.content}
      </div>

      {/* Timestamp */}
      <span className="mt-1 mr-1 ml-1 text-[10px] text-slate-400">
        {formatRelativeTime(message.sentAt)}
      </span>
    </div>
  );
}
