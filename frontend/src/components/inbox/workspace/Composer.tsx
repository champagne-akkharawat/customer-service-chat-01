'use client';

import { useState, useEffect, useRef } from 'react';
import { useConversationStore } from '@/stores/conversationStore';
import { useInboxStore } from '@/stores/inboxStore';
import { sendMessage } from '@/actions/messages';
import type { ThreadItem } from '@/types/message';

/**
 * Message composer with a toolbar, resizable textarea, and send button.
 * Reads/writes draftMessage from conversationStore.
 * Disabled when no conversation is selected.
 */
export function Composer() {
  const selectedConversationId = useInboxStore((s) => s.selectedConversationId);
  const draftMessage = useConversationStore((s) => s.draftMessage);
  const setDraft = useConversationStore((s) => s.setDraft);
  const clearDraft = useConversationStore((s) => s.clearDraft);
  const appendThreadItem = useConversationStore((s) => s.appendThreadItem);

  const [isSending, setIsSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isDisabled = selectedConversationId === null;

  // Move focus to the textarea when a conversation is selected
  useEffect(() => {
    if (selectedConversationId !== null) {
      textareaRef.current?.focus();
    }
  }, [selectedConversationId]);

  const canSend = !isDisabled && draftMessage.trim().length > 0 && !isSending;

  async function handleSend() {
    if (!canSend || !selectedConversationId) return;
    setIsSending(true);
    try {
      const message = await sendMessage(selectedConversationId, draftMessage.trim());
      const threadItem: ThreadItem = { itemType: 'message', ...message };
      appendThreadItem(threadItem);
      clearDraft();
    } finally {
      setIsSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Enter without Shift → send; Shift+Enter → new line (default behavior)
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div
      aria-label="Message composer"
      className={`shrink-0 border-t border-slate-200 bg-white ${isDisabled ? 'opacity-50' : ''}`}
    >
      {/* Toolbar */}
      <div className="flex items-center gap-1 border-b border-slate-100 px-3 py-1.5">
        <ToolbarButton label="Bold" shortLabel="B" bold />
        <ToolbarButton label="Italic" shortLabel="I" italic />
        <ToolbarDivider />
        <ToolbarButton label="Link" shortLabel="🔗" />
        <ToolbarButton label="Attach file" shortLabel="📎" />
        <ToolbarButton label="Emoji" shortLabel="😊" />
        <ToolbarButton label="Quick reply" shortLabel="⚡" />
      </div>

      {/* Textarea */}
      <div className="px-3 pt-2 pb-1">
        <textarea
          ref={textareaRef}
          disabled={isDisabled}
          value={draftMessage}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isDisabled ? 'Select a conversation to reply…' : 'Type a message…'}
          aria-label="Message input"
          rows={3}
          className="w-full resize-none rounded-md bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed"
          style={{ maxHeight: '7.5rem' }} /* ~5 lines */
        />
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-3 pb-3">
        <span className="text-[11px] text-slate-400">Shift+Enter for new line</span>
        <button
          type="button"
          disabled={!canSend}
          onClick={handleSend}
          className="rounded-md bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSending ? 'Sending…' : 'Send'}
        </button>
      </div>
    </div>
  );
}

/* ── Internal helpers ──────────────────────────────────────────────── */

interface ToolbarButtonProps {
  label: string;
  shortLabel: string;
  bold?: boolean;
  italic?: boolean;
}

function ToolbarButton({ label, shortLabel, bold, italic }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className="flex h-6 w-6 items-center justify-center rounded text-xs text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-500"
    >
      <span
        className={`select-none leading-none ${bold ? 'font-bold' : ''} ${italic ? 'italic' : ''}`}
      >
        {shortLabel}
      </span>
    </button>
  );
}

function ToolbarDivider() {
  return <div className="mx-0.5 h-4 w-px bg-slate-200" />;
}
