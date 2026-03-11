'use client';

import { useInboxStore, selectSelectedConversation } from '@/stores/inboxStore';
import type { CustomerProfile } from '@/types/customer';
import { IdentitySection } from './IdentitySection';
import { ContactInfoSection } from './ContactInfoSection';
import { ConversationMetaSection } from './ConversationMetaSection';
import { TagsSection } from './TagsSection';
import { AgentNoteSection } from './AgentNoteSection';
import { OrderHistorySection } from './OrderHistorySection';

// ---------------------------------------------------------------------------
// Mock customer data — Phase 10 will replace this with real data fetching
// ---------------------------------------------------------------------------
const MOCK_CUSTOMER: CustomerProfile = {
  id: 'mock-customer-1',
  displayName: 'Nattapong Wichitwong',
  avatarUrl: null,
  phone: '+66 81 234 5678',
  email: 'nattapong.w@example.com',
  location: 'Bangkok, Thailand',
  channels: [
    { channel: 'LINE', handle: '@nattapong_w' },
    { channel: 'INSTAGRAM', handle: '@nattapong.ig' },
  ],
  tags: ['VIP', 'repeat-buyer', 'loyalty-member'],
  agentNote: 'Customer prefers Thai language. Has escalation history from Q3 2024.',
  orderHistory: [
    {
      orderId: 'ORD-2025-00123',
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'delivered',
      totalAmount: 1890,
      currency: 'THB',
    },
    {
      orderId: 'ORD-2025-00098',
      createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'delivered',
      totalAmount: 3450,
      currency: 'THB',
    },
    {
      orderId: 'ORD-2025-00071',
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'cancelled',
      totalAmount: 990,
      currency: 'THB',
    },
  ],
};

// Stub save handler — Phase 10 will replace with real API call
async function saveAgentNote(note: string): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 400));
  console.log('[RightPanel] Agent note saved:', note);
}

function Divider() {
  return <div className="mx-4 border-t border-slate-100" />;
}

export function RightPanel() {
  const conversation = useInboxStore(selectSelectedConversation);

  if (!conversation) {
    return (
      <div className="flex h-full w-[240px] shrink-0 flex-col items-center justify-center border-l border-slate-200 bg-white">
        <p className="px-4 text-center text-xs text-slate-400">No conversation selected</p>
      </div>
    );
  }

  return (
    <div className="flex h-full w-[240px] shrink-0 flex-col overflow-y-auto border-l border-slate-200 bg-white">
      <IdentitySection customer={MOCK_CUSTOMER} conversation={conversation} />
      <Divider />
      <ContactInfoSection customer={MOCK_CUSTOMER} />
      <Divider />
      <ConversationMetaSection conversation={conversation} />
      <Divider />
      <TagsSection tags={MOCK_CUSTOMER.tags} />
      <Divider />
      <AgentNoteSection
        initialNote={MOCK_CUSTOMER.agentNote}
        onSave={saveAgentNote}
      />
      <Divider />
      <OrderHistorySection orders={MOCK_CUSTOMER.orderHistory} />
    </div>
  );
}
