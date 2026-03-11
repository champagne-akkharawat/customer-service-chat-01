'use client';

import { useInboxStore } from '@/stores/inboxStore';
import { ProfileHeader } from './ProfileHeader';
import { ThreadArea } from './ThreadArea';
import { Composer } from './Composer';

/**
 * Main workspace region of the inbox.
 * Shows ProfileHeader → ThreadArea → Composer when a conversation is selected,
 * or a placeholder when none is selected.
 */
export function MainWorkspace() {
  const selectedConversationId = useInboxStore((s) => s.selectedConversationId);

  if (!selectedConversationId) {
    return (
      <main className="flex min-w-0 flex-1 flex-col items-center justify-center bg-white">
        <p className="text-sm text-slate-400">Select a conversation to get started</p>
      </main>
    );
  }

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-white">
      <ProfileHeader />
      <ThreadArea />
      <Composer />
    </main>
  );
}
