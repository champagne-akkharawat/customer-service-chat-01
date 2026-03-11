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
      <div
        className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4"
        aria-label="Loading messages"
        aria-busy="true"
      >
        <MessageBubbleSkeleton align="left" width="w-48" />
        <MessageBubbleSkeleton align="right" width="w-56" />
        <MessageBubbleSkeleton align="left" width="w-64" />
        <MessageBubbleSkeleton align="right" width="w-40" />
        <MessageBubbleSkeleton align="left" width="w-52" />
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

/* ── Internal skeleton ─────────────────────────────────────────────── */

function MessageBubbleSkeleton({ align, width }: { align: 'left' | 'right'; width: string }) {
  return (
    <div
      aria-hidden="true"
      className={`flex animate-pulse ${align === 'right' ? 'justify-end' : 'justify-start'}`}
    >
      <div className={`${width} space-y-1.5`}>
        <div className="h-10 rounded-2xl bg-slate-200" />
        <div className={`h-2.5 w-16 rounded bg-slate-200 ${align === 'right' ? 'ml-auto' : ''}`} />
      </div>
    </div>
  );
}
