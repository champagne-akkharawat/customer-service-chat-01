'use client';

import { useConversations } from '@/hooks/useConversations';
import { useActiveConversation } from '@/hooks/useActiveConversation';
import { useRealtimeInbox } from '@/hooks/useRealtimeInbox';
import { LeftColumn } from './left-column/LeftColumn';
import { SecondaryColumn } from './secondary-column/SecondaryColumn';
import { MainWorkspace } from './workspace/MainWorkspace';
import { RightPanel } from './right-panel/RightPanel';
import { TransferDialog } from './workspace/TransferDialog';

export function InboxShell() {
  // Fetch all conversations on mount and populate the inbox store
  useConversations();

  // Fetch messages + customer data when a conversation is selected
  const { customer } = useActiveConversation();

  // Open SSE stream and apply real-time updates to the inbox / conversation stores
  const { isConnected } = useRealtimeInbox();

  return (
    <div className="relative flex h-full w-full min-w-[1280px] flex-row overflow-hidden">
      {/* Real-time connection indicator — top-right corner */}
      <span
        title={isConnected ? 'Real-time connected' : 'Real-time disconnected'}
        aria-live="polite"
        aria-label={isConnected ? 'Real-time connected' : 'Real-time disconnected'}
        className={[
          'absolute right-3 top-3 z-10 size-2 rounded-full',
          isConnected ? 'bg-green-500' : 'bg-red-400',
        ].join(' ')}
      />

      {/* LeftColumn — 220px */}
      <LeftColumn />

      {/* SecondaryColumn — 200px */}
      <SecondaryColumn />

      {/* MainWorkspace — flex-1 */}
      <MainWorkspace />

      {/* RightPanel — 240px */}
      <RightPanel customer={customer} />

      {/* Transfer dialog — always mounted, controlled by uiStore */}
      <TransferDialog />
    </div>
  );
}
