'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import { useInboxStore } from '@/stores/inboxStore';
import type { Conversation } from '@/types/conversation';

interface ConversationsResponse {
  conversations: Conversation[];
  total: number;
  page: number;
  limit: number;
}

interface UseConversationsResult {
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useConversations(): UseConversationsResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const setConversations = useInboxStore((s) => s.setConversations);
  const setIsLoadingConversations = useInboxStore((s) => s.setIsLoadingConversations);

  const fetchConversations = useCallback(async () => {
    setIsLoading(true);
    setIsLoadingConversations(true);
    setError(null);
    try {
      const data = await apiClient.get<ConversationsResponse>(API_ENDPOINTS.conversations);
      setConversations(data.conversations);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch conversations'));
    } finally {
      setIsLoading(false);
      setIsLoadingConversations(false);
    }
  }, [setConversations]);

  useEffect(() => {
    void fetchConversations();
  }, [fetchConversations]);

  return { isLoading, error, refetch: fetchConversations };
}
