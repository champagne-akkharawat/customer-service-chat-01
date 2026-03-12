'use client'

import { useRouter, useParams } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import type { Conversation } from '@/lib/api/types'
import { useAuth } from '@/lib/auth/AuthContext'

interface Props {
  conversation: Conversation
}

const channelColors: Record<string, string> = {
  LINE: 'bg-green-100 text-green-800',
  IG: 'bg-pink-100 text-pink-800',
  FB: 'bg-blue-100 text-blue-800',
}

function formatTime(ts: string) {
  const d = new Date(ts)
  const now = new Date()
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export function ConversationCard({ conversation: conv }: Props) {
  const router = useRouter()
  const params = useParams()
  const { agent } = useAuth()
  const isActive = params?.conversationId === conv.conversationId

  const ownerLabel =
    conv.owner == null
      ? null
      : conv.owner.agentId === agent?.agentId
        ? 'you'
        : conv.owner.shortName

  return (
    <button
      onClick={() => router.push(`/inbox/${conv.conversationId}`)}
      className={cn(
        'w-full text-left px-3 py-2.5 rounded-lg transition-colors hover:bg-accent',
        isActive && 'bg-accent',
      )}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="text-sm font-medium truncate">{conv.customer.fullName}</span>
        {conv.lastMessage && (
          <span className="text-xs text-muted-foreground shrink-0">
            {formatTime(conv.lastMessage.timestamp)}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5 mt-0.5">
        <span className={cn('text-xs px-1.5 py-0.5 rounded font-medium', channelColors[conv.channel.type])}>
          {conv.channel.type}
        </span>
        {ownerLabel && (
          <span className="text-xs text-muted-foreground truncate">
            Owner: {ownerLabel}
          </span>
        )}
      </div>
      {conv.lastMessage && (
        <p className="text-xs text-muted-foreground truncate mt-0.5">
          {conv.lastMessage.preview}
        </p>
      )}
    </button>
  )
}
