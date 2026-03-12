import { Badge } from '@/components/ui/badge'
import type { Conversation } from '@/lib/api/types'
import { cn } from '@/lib/utils'

interface Props {
  conversation: Conversation
}

const channelColors: Record<string, string> = {
  LINE: 'bg-green-100 text-green-800 border-green-200',
  IG: 'bg-pink-100 text-pink-800 border-pink-200',
  FB: 'bg-blue-100 text-blue-800 border-blue-200',
}

export function ConversationHeader({ conversation: conv }: Props) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b shrink-0">
      <span className={cn('text-xs px-2 py-0.5 rounded border font-medium', channelColors[conv.channel.type])}>
        {conv.channel.type}
      </span>
      <h2 className="font-semibold text-sm">{conv.customer.fullName}</h2>
      <Badge variant={conv.status === 'waiting' ? 'secondary' : 'default'} className="ml-auto text-xs">
        {conv.status}
      </Badge>
    </div>
  )
}
