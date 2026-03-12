'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/lib/auth/AuthContext'
import { useStore } from '@/lib/store/useStore'
import { getConversation, getMessages } from '@/lib/api/conversations'
import { getCustomer } from '@/lib/api/customers'
import { openConversation, closeConversation } from '@/lib/ws/wsService'
import type { Conversation, Customer } from '@/lib/api/types'
import { ConversationHeader } from '@/components/conversation/ConversationHeader'
import { MessageThread } from '@/components/conversation/MessageThread'
import { MessageComposer } from '@/components/conversation/MessageComposer'
import { CustomerPanel } from '@/components/customer/CustomerPanel'

export default function ConversationPage() {
  const { conversationId } = useParams<{ conversationId: string }>()
  const { token } = useAuth()
  const { setMessages, setActiveConversation, conversations } = useStore()

  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [customer, setCustomer] = useState<Customer | null>(null)

  // Keep conversation in sync with store (for real-time ownership/status updates)
  const storeConv = useStore((s) =>
    s.conversations.find((c) => c.conversationId === conversationId) ?? null,
  )

  useEffect(() => {
    if (!token || !conversationId) return

    setActiveConversation(conversationId)

    Promise.all([
      getConversation(conversationId, token),
      getMessages(conversationId, token),
    ])
      .then(([conv, msgs]) => {
        setConversation(conv)
        setMessages(msgs)
        openConversation(conversationId)
        return getCustomer(conv.customer.customerId, token)
      })
      .then(setCustomer)
      .catch(console.error)

    return () => {
      closeConversation(conversationId)
      setActiveConversation(null)
      setMessages([])
    }
  }, [conversationId, token, setActiveConversation, setMessages])

  // Sync store updates into local conversation state
  useEffect(() => {
    if (storeConv) setConversation(storeConv)
  }, [storeConv])

  return (
    <div className="flex h-full overflow-hidden">
      {/* Main conversation area */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {conversation && <ConversationHeader conversation={conversation} />}
        <MessageThread />
        {conversationId && <MessageComposer conversationId={conversationId} />}
      </div>

      {/* Customer panel — right sidebar */}
      <div className="w-72 shrink-0 overflow-hidden">
        <CustomerPanel customer={customer} conversation={conversation} />
      </div>
    </div>
  )
}
