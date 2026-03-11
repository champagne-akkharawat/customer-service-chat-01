'use client';

import { useConversations } from '@/hooks/useConversations';
import { useActiveConversation } from '@/hooks/useActiveConversation';
import { LeftColumn } from './left-column/LeftColumn';
import { SecondaryColumn } from './secondary-column/SecondaryColumn';
import { MainWorkspace } from './workspace/MainWorkspace';
import { RightPanel } from './right-panel/RightPanel';

export function InboxShell() {
  // Fetch all conversations on mount and populate the inbox store
  useConversations();

  // Fetch messages + customer data when a conversation is selected
  const { customer } = useActiveConversation();

  return (
    <div className="flex h-full w-full min-w-[1280px] flex-row overflow-hidden">
      {/* LeftColumn — 220px */}
      <LeftColumn />

      {/* SecondaryColumn — 200px */}
      <SecondaryColumn />

      {/* MainWorkspace — flex-1 */}
      <MainWorkspace />

      {/* RightPanel — 240px */}
      <RightPanel customer={customer} />
    </div>
  );
}
