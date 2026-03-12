'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth/AuthContext'
import { useStore } from '@/lib/store/useStore'
import { apiFetch } from '@/lib/api/client'
import type { Conversation } from '@/lib/api/types'
import { ConversationCard } from './ConversationCard'

export function MyOngoingColumn() {
  const { token, agent } = useAuth()
  const storeConversations = useStore((s) => s.conversations)
  const [localConvs, setLocalConvs] = useState<Conversation[]>([])

  useEffect(() => {
    if (!token || !agent) return
    apiFetch<Conversation[]>(`/conversations?status=ongoing&owner=me`, { token })
      .then(setLocalConvs)
      .catch(console.error)
  }, [token, agent])

  // Reflect WS updates: filter store for my ongoing
  useEffect(() => {
    if (!agent || storeConversations.length === 0) return
    const mine = storeConversations.filter(
      (c) => c.status === 'ongoing' && c.owner?.agentId === agent.agentId,
    )
    setLocalConvs(mine)
  }, [storeConversations, agent])

  return (
    <div className="flex flex-col h-full border-r">
      <div className="px-3 py-3 border-b">
        <p className="text-sm font-semibold">My Ongoing</p>
      </div>
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5">
        {localConvs.map((c) => (
          <ConversationCard key={c.conversationId} conversation={c} />
        ))}
        {localConvs.length === 0 && (
          <p className="px-1 py-2 text-xs text-muted-foreground">No ongoing conversations</p>
        )}
      </div>
    </div>
  )
}
