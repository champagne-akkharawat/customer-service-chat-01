import type { Conversation, Message } from '@/lib/api/types'

export interface StoreState {
  conversations: Conversation[]
  activeConversationId: string | null
  messages: Message[]

  // Actions
  setConversations: (list: Conversation[]) => void
  conversationPrepend: (c: Conversation) => void
  conversationMerge: (id: string, changes: Partial<Conversation>) => void
  setActiveConversation: (id: string | null) => void
  setMessages: (msgs: Message[]) => void
  messageAppend: (conversationId: string, msg: Message) => void
}
