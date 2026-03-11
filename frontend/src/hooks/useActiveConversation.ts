'use client';

import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { useInboxStore, selectSelectedConversation } from '@/stores/inboxStore';
import { useConversationStore } from '@/stores/conversationStore';
import type { CustomerProfile } from '@/types/customer';
import type { ThreadItem } from '@/types/message';

interface MessagesResponse {
  items: ThreadItem[];
  nextCursor: string | null;
}

interface UseActiveConversationResult {
  customer: CustomerProfile | null;
  isLoading: boolean;
  error: Error | null;
}

export function useActiveConversation(): UseActiveConversationResult {
  const selectedConversationId = useInboxStore((s) => s.selectedConversationId);
  const selectedConversation = useInboxStore(selectSelectedConversation);
  const setThread = useConversationStore((s) => s.setThread);
  const setLoading = useConversationStore((s) => s.setLoading);

  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!selectedConversationId || !selectedConversation) {
      // Reset when deselected
      setThread([]);
      setCustomer(null);
      setError(null);
      return;
    }

    const conversationId = selectedConversationId;
    const customerId = selectedConversation.customerId;

    let cancelled = false;

    async function fetchData() {
      setIsLoading(true);
      setLoading(true);
      setError(null);

      try {
        const [messagesData, customerData] = await Promise.all([
          apiClient.get<MessagesResponse>(API_ENDPOINTS.conversationMessages(conversationId)),
          apiClient.get<CustomerProfile>(API_ENDPOINTS.customer(customerId)),
        ]);

        if (!cancelled) {
          setThread(messagesData.items);
          setCustomer(customerData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error('Failed to load conversation data'));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
          setLoading(false);
        }
      }
    }

    void fetchData();

    return () => {
      cancelled = true;
    };
  }, [selectedConversationId, selectedConversation, setThread, setLoading]);

  return { customer, isLoading, error };
}
