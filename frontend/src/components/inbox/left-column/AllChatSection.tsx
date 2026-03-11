'use client';

import { useInboxStore, selectAllConversations } from '@/stores/inboxStore';
import { ContactCard } from '../shared/ContactCard';

/**
 * "All chat" section showing every visible conversation with a grey badge.
 */
export function AllChatSection() {
  const conversations = useInboxStore(selectAllConversations);
  const selectedId = useInboxStore((s) => s.selectedConversationId);
  const setSelected = useInboxStore((s) => s.setSelectedConversation);

  return (
    <section aria-label="All chat">
      <div className="flex items-center justify-between px-3 py-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          All chat
        </span>
        <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-300 px-1 text-[10px] font-semibold text-slate-700">
          {conversations.length}
        </span>
      </div>
      <div>
        {conversations.map((conv) => (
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
