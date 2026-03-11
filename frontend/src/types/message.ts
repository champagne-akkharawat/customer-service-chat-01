export type MessageSenderType = 'customer' | 'agent' | 'system';

export interface Message {
  id: string;
  conversationId: string;
  senderType: MessageSenderType;
  senderId: string | null;   // null for system events
  senderName: string;
  content: string;
  sentAt: string;            // ISO 8601
  isRead: boolean;
}

export interface SystemEvent {
  id: string;
  conversationId: string;
  eventType: 'agent_pickup' | 'agent_transfer' | 'resolved' | 'conversation_started';
  description: string;
  occurredAt: string;
}

export type ThreadItem =
  | ({ itemType: 'message' } & Message)
  | ({ itemType: 'event'   } & SystemEvent);
