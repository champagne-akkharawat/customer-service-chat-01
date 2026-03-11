'use client';

import { useInboxStore, selectSelectedConversation } from '@/stores/inboxStore';
import type { CustomerProfile } from '@/types/customer';
import { IdentitySection } from './IdentitySection';
import { ContactInfoSection } from './ContactInfoSection';
import { ConversationMetaSection } from './ConversationMetaSection';
import { TagsSection } from './TagsSection';
import { AgentNoteSection } from './AgentNoteSection';
import { OrderHistorySection } from './OrderHistorySection';

// Stub save handler — Phase 11+ will replace with real API call
async function saveAgentNote(note: string): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 400));
  console.log('[RightPanel] Agent note saved:', note);
}

function Divider() {
  return <div className="mx-4 border-t border-slate-100" />;
}

interface RightPanelProps {
  customer: CustomerProfile | null;
}

export function RightPanel({ customer }: RightPanelProps) {
  const conversation = useInboxStore(selectSelectedConversation);

  if (!conversation) {
    return (
      <div className="flex h-full w-[240px] shrink-0 flex-col items-center justify-center border-l border-slate-200 bg-white">
        <p className="px-4 text-center text-xs text-slate-400">No conversation selected</p>
      </div>
    );
  }

  // Conversation selected but customer data still loading
  if (!customer) {
    return (
      <div className="flex h-full w-[240px] shrink-0 flex-col items-center justify-center border-l border-slate-200 bg-white">
        <p className="px-4 text-center text-xs text-slate-400">Loading customer…</p>
      </div>
    );
  }

  return (
    <div className="flex h-full w-[240px] shrink-0 flex-col overflow-y-auto border-l border-slate-200 bg-white">
      <IdentitySection customer={customer} conversation={conversation} />
      <Divider />
      <ContactInfoSection customer={customer} />
      <Divider />
      <ConversationMetaSection conversation={conversation} />
      <Divider />
      <TagsSection tags={customer.tags} />
      <Divider />
      <AgentNoteSection
        initialNote={customer.agentNote}
        onSave={saveAgentNote}
      />
      <Divider />
      <OrderHistorySection orders={customer.orderHistory} />
    </div>
  );
}
