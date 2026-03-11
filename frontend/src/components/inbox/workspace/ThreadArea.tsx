'use client';

import { useEffect, useRef } from 'react';
import { useConversationStore } from '@/stores/conversationStore';
import { MessageBubble } from './MessageBubble';
import { SystemEvent } from './SystemEvent';

/**
 * Scrollable thread of messages and system events for the selected conversation.
 * Auto-scrolls to the bottom when new items arrive.
 */
export function ThreadArea() {
  const threadItems = useConversationStore((s) => s.threadItems);
  const isLoading = useConversationStore((s) => s.isLoading);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when thread items change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadItems]);

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <span className="text-sm text-slate-400">Loading messages…</span>
      </div>
    );
  }

  if (threadItems.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <span className="text-sm text-slate-400">No messages yet</span>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
      {threadItems.map((item) => {
        if (item.itemType === 'message') {
          return <MessageBubble key={item.id} message={item} />;
        }
        return <SystemEvent key={item.id} event={item} />;
      })}
      {/* Bottom anchor for auto-scroll */}
      <div ref={bottomRef} />
    </div>
  );
}
