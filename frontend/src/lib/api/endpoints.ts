export const API_ENDPOINTS = {
  conversations: '/api/conversations',
  conversationMessages: (id: string) => `/api/conversations/${id}/messages`,
  customer: (id: string) => `/api/customers/${id}`,
  conversationsStream: '/api/conversations/stream',
} as const;
