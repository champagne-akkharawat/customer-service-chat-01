import { useStore } from '@/lib/store/useStore'
import type { ServerEvent } from './types'
import { apiFetch } from '@/lib/api/client'
import type { Conversation, Message } from '@/lib/api/types'

const WS_URL = (process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:8080').replace(/\/$/, '')

let socket: WebSocket | null = null
let currentToken: string | null = null
let reconnectTimeout: ReturnType<typeof setTimeout> | null = null
let reconnectDelay = 1000
const MAX_DELAY = 30000

export function initWebSocket(token: string): void {
  currentToken = token
  reconnectDelay = 1000
  connect()
}

export function destroyWebSocket(): void {
  currentToken = null
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout)
    reconnectTimeout = null
  }
  if (socket) {
    socket.onclose = null // prevent reconnect
    socket.close()
    socket = null
  }
}

export function openConversation(conversationId: string): void {
  send({ event: 'view:open', data: { conversationId } })
}

export function closeConversation(conversationId: string): void {
  send({ event: 'view:close', data: { conversationId } })
}

function send(payload: unknown): void {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload))
  }
}

function connect(): void {
  if (!currentToken) return
  const url = `${WS_URL}/ws?token=${encodeURIComponent(currentToken)}`
  socket = new WebSocket(url)

  socket.onopen = () => {
    reconnectDelay = 1000
  }

  socket.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data as string) as ServerEvent
      const store = useStore.getState()
      switch (msg.event) {
        case 'conversation.new':
          store.conversationPrepend(msg.data)
          break
        case 'conversation.updated':
          store.conversationMerge(msg.data.conversationId, msg.data.changes)
          break
        case 'message.new':
          store.messageAppend(msg.data.conversationId, msg.data.message)
          break
      }
    } catch {
      // ignore malformed messages
    }
  }

  socket.onclose = () => {
    socket = null
    if (currentToken) {
      scheduleReconnect()
    }
  }

  socket.onerror = () => {
    // onclose will fire after onerror, which handles reconnect
  }
}

function scheduleReconnect(): void {
  if (reconnectTimeout) clearTimeout(reconnectTimeout)
  reconnectTimeout = setTimeout(async () => {
    reconnectTimeout = null
    if (!currentToken) return
    connect()
    // Re-fetch to catch missed events
    try {
      const { setConversations, activeConversationId, setMessages } = useStore.getState()
      const convs = await apiFetch<Conversation[]>('/conversations', { token: currentToken })
      setConversations(convs)
      if (activeConversationId) {
        const msgs = await apiFetch<Message[]>(
          `/conversations/${activeConversationId}/messages`,
          { token: currentToken },
        )
        setMessages(msgs)
        openConversation(activeConversationId)
      }
    } catch {
      // best-effort
    }
  }, reconnectDelay)
  reconnectDelay = Math.min(reconnectDelay * 2, MAX_DELAY)
}
