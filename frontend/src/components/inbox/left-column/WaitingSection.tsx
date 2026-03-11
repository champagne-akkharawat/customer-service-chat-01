'use client';

import { useInboxStore, selectWaiting } from '@/stores/inboxStore';
import { ContactCard } from '../shared/ContactCard';

/**
 * "Waiting for pickup" section with a red badge showing count.
 */
export function WaitingSection() {
  const waiting = useInboxStore(selectWaiting);
  const selectedId = useInboxStore((s) => s.selectedConversationId);
  const setSelected = useInboxStore((s) => s.setSelectedConversation);

  return (
    <section aria-label="Waiting for pickup">
      <div className="flex items-center justify-between px-3 py-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Waiting for pickup
        </span>
        {waiting.length > 0 && (
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {waiting.length}
          </span>
        )}
      </div>
      <div>
        {waiting.map((conv) => (
          <ContactCard
            key={conv.id}
            conversation={conv}
            isSelected={conv.id === selectedId}
            onClick={() => setSelected(conv.id)}
          />
        ))}
      </div>
    </section>
  );
}
