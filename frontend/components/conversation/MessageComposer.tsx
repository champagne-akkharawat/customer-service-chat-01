'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth/AuthContext'
import { sendMessage } from '@/lib/api/conversations'

interface Props {
  conversationId: string
}

export function MessageComposer({ conversationId }: Props) {
  const { token } = useAuth()
  const [content, setContent] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = content.trim()
    if (!trimmed || !token) return
    setSending(true)
    try {
      await sendMessage(conversationId, trimmed, token)
      setContent('')
      // Message will arrive via WebSocket echo → store.messageAppend
    } catch (err) {
      console.error('send message:', err)
    } finally {
      setSending(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend(e as unknown as React.FormEvent)
    }
  }

  return (
    <form onSubmit={handleSend} className="flex gap-2 p-3 border-t shrink-0">
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type a message… (Enter to send, Shift+Enter for newline)"
        rows={2}
        disabled={sending}
        className="flex-1 resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
      />
      <Button type="submit" disabled={sending || !content.trim()} className="self-end">
        Send
      </Button>
    </form>
  )
}
