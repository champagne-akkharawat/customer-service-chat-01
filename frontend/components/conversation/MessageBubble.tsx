import { cn } from '@/lib/utils'
import type { Message } from '@/lib/api/types'

interface Props {
  message: Message
  isAgent: boolean
}

function formatTime(ts: string) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function MessageBubble({ message: msg, isAgent }: Props) {
  return (
    <div className={cn('flex flex-col gap-0.5 max-w-[70%]', isAgent ? 'ml-auto items-end' : 'items-start')}>
      <span className="text-xs text-muted-foreground px-1">{msg.sender.shortName}</span>
      <div
        className={cn(
          'px-3 py-2 rounded-2xl text-sm leading-relaxed',
          isAgent
            ? 'bg-primary text-primary-foreground rounded-br-sm'
            : 'bg-muted rounded-bl-sm',
        )}
      >
        {msg.content}
      </div>
      <span className="text-xs text-muted-foreground px-1">{formatTime(msg.createdAt)}</span>
    </div>
  )
}
