'use server';

import { SendMessageSchema } from '@/lib/validators/messageSchema';
import type { Message } from '@/types/message';

/**
 * Sends a message in a conversation.
 * Returns the new Message object.
 */
export async function sendMessage(conversationId: string, content: string): Promise<Message> {
  const parsed = SendMessageSchema.safeParse({ conversationId, content });
  if (!parsed.success) {
    throw new Error(`Invalid input: ${parsed.error.message}`);
  }

  // Mock API delay
  await new Promise<void>((resolve) => setTimeout(resolve, 300));

  return {
    id: crypto.randomUUID(),
    conversationId,
    senderType: 'agent',
    senderId: 'mock-agent-id',
    senderName: 'Agent',
    content,
    sentAt: new Date().toISOString(),
    isRead: true,
  };
}
