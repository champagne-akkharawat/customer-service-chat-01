import { create } from 'zustand';
import type { Conversation, ConversationListFilters } from '@/types/conversation';
import type { Channel } from '@/types/channel';

interface InboxState {
  conversations: Conversation[];
  filters: ConversationListFilters;
  selectedConversationId: string | null;
  isLoadingConversations: boolean;

  // Actions
  setConversations: (c: Conversation[]) => void;
  setIsLoadingConversations: (loading: boolean) => void;
  upsertConversation: (c: Conversation) => void;
  removeConversation: (id: string) => void;
  setSelectedConversation: (id: string | null) => void;
  setSearch: (q: string) => void;
  setChannelFilter: (ch: Channel | 'ALL') => void;
}

// Helper: sort by lastActivityAt descending
const byLastActivity = (a: Conversation, b: Conversation) =>
  new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime();

// Helper: build a filter predicate from current filters
const applyFilters =
  (filters: ConversationListFilters) =>
  (c: Conversation): boolean => {
    if (filters.channel !== 'ALL' && c.channel !== filters.channel) return false;
    if (filters.search) {
      const q = filters.search.toLowerCase();
      if (
        !c.customerDisplayName.toLowerCase().includes(q) &&
        !c.channelHandle.toLowerCase().includes(q) &&
        !c.lastMessagePreview.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  };

// Selectors (pure functions, used with useInboxStore(selector))
export const selectWaiting = (state: InboxState) =>
  state.conversations
    .filter((c) => c.status === 'waiting')
    .filter(applyFilters(state.filters))
    .sort(byLastActivity);

export const selectMyOngoing = (agentId: string) => (state: InboxState) =>
  state.conversations
    .filter((c) => c.status === 'ongoing' && c.assignedAgentId === agentId)
    .sort(byLastActivity);

export const selectAllConversations = (state: InboxState) =>
  state.conversations.filter(applyFilters(state.filters)).sort(byLastActivity);

export const selectSelectedConversation = (state: InboxState) =>
  state.conversations.find((c) => c.id === state.selectedConversationId) ?? null;

export const useInboxStore = create<InboxState>((set) => ({
  conversations: [],
  filters: { channel: 'ALL', search: '' },
  selectedConversationId: null,
  isLoadingConversations: false,

  setConversations: (conversations) => set({ conversations }),

  setIsLoadingConversations: (loading) => set({ isLoadingConversations: loading }),

  upsertConversation: (conversation) =>
    set((state) => {
      const idx = state.conversations.findIndex((c) => c.id === conversation.id);
      if (idx === -1) {
        return { conversations: [...state.conversations, conversation] };
      }
      const updated = [...state.conversations];
      updated[idx] = conversation;
      return { conversations: updated };
    }),

  removeConversation: (id) =>
    set((state) => ({
      conversations: state.conversations.filter((c) => c.id !== id),
      selectedConversationId:
        state.selectedConversationId === id ? null : state.selectedConversationId,
    })),

  setSelectedConversation: (id) => set({ selectedConversationId: id }),

  setSearch: (q) =>
    set((state) => ({ filters: { ...state.filters, search: q } })),

  setChannelFilter: (ch) =>
    set((state) => ({ filters: { ...state.filters, channel: ch } })),
}));
