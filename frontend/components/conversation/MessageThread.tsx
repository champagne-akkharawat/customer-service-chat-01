'use client'

import { useEffect, useRef } from 'react'
import { useStore } from '@/lib/store/useStore'
import { useAuth } from '@/lib/auth/AuthContext'
import { MessageBubble } from './MessageBubble'

export function MessageThread() {
  const messages = useStore((s) => s.messages)
  const { agent } = useAuth()
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
      {messages.map((msg) => (
        <MessageBubble
          key={msg.messageId}
          message={msg}
          isAgent={msg.sender.type === 'agent' && msg.sender.agentId === agent?.agentId}
        />
      ))}
      {messages.length === 0 && (
        <p className="text-center text-sm text-muted-foreground py-8">No messages yet</p>
      )}
      <div ref={bottomRef} />
    </div>
  )
}
