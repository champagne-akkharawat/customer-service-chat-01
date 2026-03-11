'use client';

import { useInboxStore, selectMyOngoing } from '@/stores/inboxStore';
import { useAuth } from '@/context/AuthContext';
import { ContactCard } from '../shared/ContactCard';

/**
 * Shows conversations currently assigned to the logged-in agent.
 */
export function MyOngoingSection() {
  const agent = useAuth();
  const ongoing = useInboxStore(selectMyOngoing(agent.id));
  const selectedId = useInboxStore((s) => s.selectedConversationId);
  const setSelected = useInboxStore((s) => s.setSelectedConversation);

  return (
    <section aria-label="My ongoing conversations">
      <div className="flex items-center justify-between px-3 py-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          My ongoing
        </span>
        <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-300 px-1 text-[10px] font-semibold text-slate-700">
          {ongoing.length}
        </span>
      </div>
      <div>
        {ongoing.map((conv) => (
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
