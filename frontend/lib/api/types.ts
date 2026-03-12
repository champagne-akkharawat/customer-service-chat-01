export interface Agent {
  agentId: string
  email: string
  fullName: string
  shortName: string
}

export interface Channel {
  channelId: number
  name: string
  type: 'LINE' | 'IG' | 'FB'
}

export interface Owner {
  agentId: string
  fullName: string
  shortName: string
}

export interface LastMessage {
  preview: string
  timestamp: string
}

export interface ConversationCustomer {
  customerId: string
  fullName: string
  shortName: string
}

export interface Conversation {
  conversationId: string
  status: 'waiting' | 'ongoing'
  channel: Channel
  customer: ConversationCustomer
  owner: Owner | null
  lastMessage: LastMessage | null
  createdAt: string
  updatedAt: string
}

export interface MessageSender {
  type: 'agent' | 'customer'
  agentId?: string
  fullName: string
  shortName: string
}

export interface Message {
  messageId: string
  conversationId: string
  sender: MessageSender
  content: string
  createdAt: string
}

export interface Customer {
  customerId: string
  fullName: string
  shortName: string
  phone: string
  email: string
  location: string
  conversationStatus: 'waiting' | 'ongoing' | 'none'
}

export interface LoginResponse {
  token: string
  agent: Agent
}

export interface ApiError {
  error: string
}
