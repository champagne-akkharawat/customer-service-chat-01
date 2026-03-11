'use client';

import { useRef, useState } from 'react';
import { Inbox } from 'lucide-react';
import { useInboxStore, selectWaiting } from '@/stores/inboxStore';
import { pickUpConversation } from '@/actions/conversations';
import { ContactCard } from '../shared/ContactCard';
import { ContactCardSkeleton } from '../shared/ContactCardSkeleton';

/**
 * "Waiting for pickup" section with a red badge showing count.
 * Clicking a card picks up the conversation (assigns to current agent).
 * Supports ↑/↓ keyboard navigation and Enter to select.
 */
export function WaitingSection() {
  const waiting = useInboxStore(selectWaiting);
  const selectedId = useInboxStore((s) => s.selectedConversationId);
  const isLoading = useInboxStore((s) => s.isLoadingConversations);
  const setSelected = useInboxStore((s) => s.setSelectedConversation);
  const upsertConversation = useInboxStore((s) => s.upsertConversation);

  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const listRef = useRef<HTMLDivElement>(null);

  async function handlePickUp(conversationId: string) {
    // Optimistically select so the workspace shows immediately
    setSelected(conversationId);
    try {
      const updated = await pickUpConversation(conversationId);
      upsertConversation(updated);
    } catch {
      // If pickup fails, the conversation remains selected but still 'waiting'
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (waiting.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.min(focusedIndex + 1, waiting.length - 1);
      setFocusedIndex(next);
      focusItem(next);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = Math.max(focusedIndex - 1, 0);
      setFocusedIndex(prev);
      focusItem(prev);
    } else if (e.key === 'Enter' && focusedIndex >= 0) {
      e.preventDefault();
      void handlePickUp(waiting[focusedIndex].id);
    }
  }

  function focusItem(index: number) {
    const items = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]');
    items?.[index]?.focus();
  }

  return (
    <section aria-label="Waiting for pickup">
      <div className="flex items-center justify-between px-3 py-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Waiting for pickup
        </span>
        {!isLoading && waiting.length > 0 && (
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {waiting.length}
          </span>
        )}
      </div>

      {isLoading ? (
        <div aria-label="Loading conversations" aria-busy="true">
          <ContactCardSkeleton />
          <ContactCardSkeleton />
          <ContactCardSkeleton />
        </div>
      ) : waiting.length === 0 ? (
        <div className="flex flex-col items-center gap-1.5 px-3 py-4 text-center">
          <Inbox size={20} className="text-slate-300" aria-hidden="true" />
          <span className="text-xs text-slate-400">No conversations waiting</span>
        </div>
      ) : (
        <div
          ref={listRef}
          role="listbox"
          aria-label="Waiting conversations"
          onKeyDown={handleKeyDown}
        >
          {waiting.map((conv, index) => (
            <div
              key={conv.id}
              role="option"
              aria-selected={conv.id === selectedId}
              tabIndex={conv.id === selectedId ? 0 : -1}
              onFocus={() => setFocusedIndex(index)}
            >
              <ContactCard
                conversation={conv}
                isSelected={conv.id === selectedId}
                onClick={() => handlePickUp(conv.id)}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
