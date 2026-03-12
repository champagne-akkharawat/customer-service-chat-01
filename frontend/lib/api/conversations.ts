import { apiFetch } from '@/lib/api/client'
import type { Conversation, Message } from '@/lib/api/types'

export function getConversation(id: string, token: string) {
  return apiFetch<Conversation>(`/conversations/${id}`, { token })
}

export function getMessages(conversationId: string, token: string) {
  return apiFetch<Message[]>(`/conversations/${conversationId}/messages`, { token })
}

export function sendMessage(conversationId: string, content: string, token: string) {
  return apiFetch<Message>(`/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content }),
    token,
  })
}

export function takeOwnership(conversationId: string, token: string) {
  return apiFetch<Conversation>(`/conversations/${conversationId}/ownership`, {
    method: 'PUT',
    body: JSON.stringify({ action: 'take' }),
    token,
  })
}

export function releaseOwnership(conversationId: string, token: string) {
  return apiFetch<Conversation>(`/conversations/${conversationId}/ownership`, {
    method: 'PUT',
    body: JSON.stringify({ action: 'release' }),
    token,
  })
}
