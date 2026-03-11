import { create } from 'zustand';
import type { ThreadItem } from '@/types/message';

interface ConversationState {
  threadItems: ThreadItem[];
  isLoading: boolean;
  draftMessage: string;

  setThread: (items: ThreadItem[]) => void;
  appendThreadItem: (item: ThreadItem) => void;
  setDraft: (text: string) => void;
  clearDraft: () => void;
  setLoading: (loading: boolean) => void;
}

export const useConversationStore = create<ConversationState>((set) => ({
  threadItems: [],
  isLoading: false,
  draftMessage: '',

  setThread: (threadItems) => set({ threadItems }),

  appendThreadItem: (item) =>
    set((state) => ({ threadItems: [...state.threadItems, item] })),

  setDraft: (draftMessage) => set({ draftMessage }),

  clearDraft: () => set({ draftMessage: '' }),

  setLoading: (isLoading) => set({ isLoading }),
}));
