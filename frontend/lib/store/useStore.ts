'use client'

import { create } from 'zustand'
import type { StoreState } from './types'
import type { Conversation, Message } from '@/lib/api/types'

export const useStore = create<StoreState>((set, get) => ({
  conversations: [],
  activeConversationId: null,
  messages: [],

  setConversations: (list) => set({ conversations: list }),

  conversationPrepend: (c) =>
    set((state) => ({ conversations: [c, ...state.conversations] })),

  conversationMerge: (id, changes) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.conversationId === id ? { ...c, ...changes } : c,
      ),
    })),

  setActiveConversation: (id) => set({ activeConversationId: id }),

  setMessages: (msgs) => set({ messages: msgs }),

  messageAppend: (conversationId, msg) => {
    const { activeConversationId, messages } = get()
    if (activeConversationId === conversationId) {
      set({ messages: [...messages, msg] })
    }
    // Also update lastMessage on the conversation card
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.conversationId === conversationId
          ? {
              ...c,
              lastMessage: {
                preview: msg.content,
                timestamp: msg.createdAt,
              },
            }
          : c,
      ),
    }))
  },
}))
