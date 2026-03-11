import type { Channel } from './channel';

export type ConversationStatus = 'waiting' | 'ongoing' | 'resolved';

export interface Conversation {
  id: string;
  channel: Channel;
  customerId: string;
  customerDisplayName: string;
  customerAvatarUrl: string | null;
  channelHandle: string;       // @username or LINE display ID
  status: ConversationStatus;
  assignedAgentId: string | null;
  lastMessagePreview: string;
  lastActivityAt: string;      // ISO 8601
  unreadCount: number;
  tags: string[];
  businessUnitId: string;
}

export interface ConversationListFilters {
  channel: Channel | 'ALL';
  search: string;              // debounced free text
}
