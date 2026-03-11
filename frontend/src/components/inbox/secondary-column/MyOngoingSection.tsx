'use client';

import { useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useInboxStore, selectMyOngoing } from '@/stores/inboxStore';
import { useAuth } from '@/context/AuthContext';
import { ContactCard } from '../shared/ContactCard';
import { ContactCardSkeleton } from '../shared/ContactCardSkeleton';

/**
 * Shows conversations currently assigned to the logged-in agent.
 * Supports ↑/↓ keyboard navigation and Enter to select.
 */
export function MyOngoingSection() {
  const agent = useAuth();
  const ongoing = useInboxStore(selectMyOngoing(agent.id));
  const selectedId = useInboxStore((s) => s.selectedConversationId);
  const isLoading = useInboxStore((s) => s.isLoadingConversations);
  const setSelected = useInboxStore((s) => s.setSelectedConversation);

  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const listRef = useRef<HTMLDivElement>(null);

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (ongoing.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.min(focusedIndex + 1, ongoing.length - 1);
      setFocusedIndex(next);
      focusItem(next);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = Math.max(focusedIndex - 1, 0);
      setFocusedIndex(prev);
      focusItem(prev);
    } else if (e.key === 'Enter' && focusedIndex >= 0) {
      e.preventDefault();
      setSelected(ongoing[focusedIndex].id);
    }
  }

  function focusItem(index: number) {
    const items = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]');
    items?.[index]?.focus();
  }

  return (
    <section aria-label="My ongoing conversations">
      <div className="flex items-center justify-between px-3 py-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          My ongoing
        </span>
        {!isLoading && (
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-300 px-1 text-[10px] font-semibold text-slate-700">
            {ongoing.length}
          </span>
        )}
      </div>

      {isLoading ? (
        <div aria-label="Loading conversations" aria-busy="true">
          <ContactCardSkeleton />
          <ContactCardSkeleton />
          <ContactCardSkeleton />
        </div>
      ) : ongoing.length === 0 ? (
        <div className="flex flex-col items-center gap-1.5 px-3 py-4 text-center">
          <CheckCircle2 size={20} className="text-slate-300" aria-hidden="true" />
          <span className="text-xs text-slate-400">No ongoing conversations assigned to you</span>
        </div>
      ) : (
        <div
          ref={listRef}
          role="listbox"
          aria-label="My ongoing conversations"
          onKeyDown={handleKeyDown}
        >
          {ongoing.map((conv, index) => (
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
                onClick={() => setSelected(conv.id)}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
