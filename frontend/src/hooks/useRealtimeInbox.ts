'use client';

import { useEffect, useRef, useState } from 'react';
import { useInboxStore } from '@/stores/inboxStore';
import { useConversationStore } from '@/stores/conversationStore';
import type { Conversation } from '@/types/conversation';
import type { ThreadItem } from '@/types/message';

type SSEEventType = 'ConversationUpdated' | 'NewMessage' | 'AgentAssigned' | 'ping';

interface SSEPayload {
  type: SSEEventType;
  payload?: Conversation | ThreadItem;
}

const SSE_URL = '/api/conversations/stream';
const RECONNECT_DELAY_MS = 5000;

export function useRealtimeInbox(): { isConnected: boolean } {
  const [isConnected, setIsConnected] = useState(false);
  const esRef = useRef<EventSource | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unmountedRef = useRef(false);

  const upsertConversation = useInboxStore((s) => s.upsertConversation);
  const appendThreadItem = useConversationStore((s) => s.appendThreadItem);

  useEffect(() => {
    unmountedRef.current = false;

    function connect() {
      if (unmountedRef.current) return;

      const es = new EventSource(SSE_URL);
      esRef.current = es;

      es.addEventListener('open', () => {
        if (!unmountedRef.current) setIsConnected(true);
      });

      es.addEventListener('ConversationUpdated', (e: MessageEvent<string>) => {
        try {
          const parsed = JSON.parse(e.data) as SSEPayload;
          if (parsed.payload) {
            upsertConversation(parsed.payload as Conversation);
          }
        } catch {
          console.error('[useRealtimeInbox] Failed to parse ConversationUpdated event', e.data);
        }
      });

      es.addEventListener('AgentAssigned', (e: MessageEvent<string>) => {
        try {
          const parsed = JSON.parse(e.data) as SSEPayload;
          if (parsed.payload) {
            upsertConversation(parsed.payload as Conversation);
          }
        } catch {
          console.error('[useRealtimeInbox] Failed to parse AgentAssigned event', e.data);
        }
      });

      es.addEventListener('NewMessage', (e: MessageEvent<string>) => {
        try {
          const parsed = JSON.parse(e.data) as SSEPayload;
          if (parsed.payload) {
            appendThreadItem(parsed.payload as ThreadItem);
          }
        } catch {
          console.error('[useRealtimeInbox] Failed to parse NewMessage event', e.data);
        }
      });

      es.addEventListener('error', () => {
        setIsConnected(false);
        es.close();
        esRef.current = null;

        if (!unmountedRef.current) {
          reconnectTimerRef.current = setTimeout(() => {
            connect();
          }, RECONNECT_DELAY_MS);
        }
      });
    }

    connect();

    return () => {
      unmountedRef.current = true;

      if (reconnectTimerRef.current !== null) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }

      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }

      setIsConnected(false);
    };
  }, [upsertConversation, appendThreadItem]);

  return { isConnected };
}
