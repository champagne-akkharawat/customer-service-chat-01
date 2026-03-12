import type { Conversation, Message } from '@/lib/api/types'

export interface ConversationNewEvent {
  event: 'conversation.new'
  data: Conversation
}

export interface ConversationUpdatedEvent {
  event: 'conversation.updated'
  data: {
    conversationId: string
    changes: Partial<Conversation>
  }
}

export interface MessageNewEvent {
  event: 'message.new'
  data: {
    conversationId: string
    message: Message
  }
}

export type ServerEvent = ConversationNewEvent | ConversationUpdatedEvent | MessageNewEvent
