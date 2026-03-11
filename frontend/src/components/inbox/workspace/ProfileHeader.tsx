'use client';

import { useState } from 'react';
import { useInboxStore, selectSelectedConversation } from '@/stores/inboxStore';
import { useUiStore } from '@/stores/uiStore';
import { resolveConversation } from '@/actions/conversations';
import { ChannelDot } from '../shared/ChannelDot';
import { StatusPill } from '../shared/StatusPill';

/**
 * 72px header for the main workspace showing the selected conversation's
 * customer info and primary action buttons.
 */
export function ProfileHeader() {
  const conversation = useInboxStore(selectSelectedConversation);
  const upsertConversation = useInboxStore((s) => s.upsertConversation);
  const openTransferDialog = useUiStore((s) => s.setTransferDialogOpen);
  const setRightPanelOpen = useUiStore((s) => s.setRightPanelOpen);

  const [isResolving, setIsResolving] = useState(false);

  if (!conversation) return null;

  const {
    customerDisplayName,
    customerAvatarUrl,
    channel,
    channelHandle,
    status,
  } = conversation;

  const initials = customerDisplayName
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  async function handleResolve() {
    if (isResolving) return;
    setIsResolving(true);
    try {
      const updated = await resolveConversation(conversation!.id);
      upsertConversation(updated);
    } finally {
      setIsResolving(false);
    }
  }

  function handleAddNote() {
    // Ensure right panel is open so the agent note textarea is visible
    setRightPanelOpen(true);
  }

  return (
    <header
      aria-label="Conversation profile header"
      className="flex h-[72px] shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4"
    >
      {/* Left: avatar + name + handle + status */}
      <div className="flex min-w-0 items-center gap-3">
        {/* Avatar with ChannelDot overlay */}
        <div className="relative shrink-0">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-slate-300 text-sm font-semibold text-slate-700">
            {customerAvatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={customerAvatarUrl}
                alt={customerDisplayName}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{initials}</span>
            )}
          </div>
          <span className="absolute -bottom-0.5 -right-0.5">
            <ChannelDot channel={channel} size={14} />
          </span>
        </div>

        {/* Name + handle + status */}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-slate-900">
              {customerDisplayName}
            </span>
            <StatusPill status={status} />
          </div>
          <div className="truncate text-[11px] text-slate-400">{channelHandle}</div>
        </div>
      </div>

      {/* Right: action buttons */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => openTransferDialog(true)}
          className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          Transfer
        </button>
        <button
          type="button"
          onClick={handleResolve}
          disabled={isResolving}
          className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isResolving ? 'Resolving…' : 'Resolve'}
        </button>
        <button
          type="button"
          onClick={handleAddNote}
          className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          + Note
        </button>
      </div>
    </header>
  );
}
