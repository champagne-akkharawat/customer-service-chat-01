'use client';

import { useInboxStore, selectWaiting } from '@/stores/inboxStore';
import { pickUpConversation } from '@/actions/conversations';
import { ContactCard } from '../shared/ContactCard';

/**
 * "Waiting for pickup" section with a red badge showing count.
 * Clicking a card picks up the conversation (assigns to current agent).
 */
export function WaitingSection() {
  const waiting = useInboxStore(selectWaiting);
  const selectedId = useInboxStore((s) => s.selectedConversationId);
  const setSelected = useInboxStore((s) => s.setSelectedConversation);
  const upsertConversation = useInboxStore((s) => s.upsertConversation);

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
            onClick={() => handlePickUp(conv.id)}
          />
        ))}
      </div>
    </section>
  );
}
