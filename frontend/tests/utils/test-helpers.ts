import type { Conversation } from '@/types/conversation';
import type { Message } from '@/types/message';

/**
 * Factory function that returns a valid Conversation object.
 * All fields are filled with sensible defaults; pass overrides to customise.
 */
export function makeMockConversation(overrides?: Partial<Conversation>): Conversation {
  return {
    id: 'conv-1',
    channel: 'LINE',
    customerId: 'customer-1',
    customerDisplayName: 'Alice Smith',
    customerAvatarUrl: null,
    channelHandle: '@alice',
    status: 'waiting',
    assignedAgentId: null,
    lastMessagePreview: 'Hello, I need help with my order.',
    lastActivityAt: '2024-01-15T10:00:00.000Z',
    unreadCount: 0,
    tags: [],
    businessUnitId: 'bu-1',
    ...overrides,
  };
}

/**
 * Factory function that returns a valid Message object.
 */
export function makeMockMessage(overrides?: Partial<Message>): Message {
  return {
    id: 'msg-1',
    conversationId: 'conv-1',
    senderType: 'customer',
    senderId: 'customer-1',
    senderName: 'Alice Smith',
    content: 'Hello, I need help.',
    sentAt: '2024-01-15T10:00:00.000Z',
    isRead: false,
    ...overrides,
  };
}
