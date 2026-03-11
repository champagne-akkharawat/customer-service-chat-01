'use server';

import { PickUpSchema, TransferSchema, ResolveSchema } from '@/lib/validators/conversationSchema';
import type { Conversation } from '@/types/conversation';

/**
 * Simulates picking up a waiting conversation and assigning it to the current agent.
 * In production this would call the backend API.
 */
export async function pickUpConversation(conversationId: string): Promise<Conversation> {
  const parsed = PickUpSchema.safeParse({ conversationId });
  if (!parsed.success) {
    throw new Error(`Invalid input: ${parsed.error.message}`);
  }

  // Mock API delay
  await new Promise<void>((resolve) => setTimeout(resolve, 500));

  // Return a mock updated conversation
  return {
    id: conversationId,
    channel: 'whatsapp',
    customerId: 'mock-customer-id',
    customerDisplayName: 'Customer',
    customerAvatarUrl: null,
    channelHandle: '@customer',
    status: 'ongoing',
    assignedAgentId: 'mock-agent-id',
    lastMessagePreview: '',
    lastActivityAt: new Date().toISOString(),
    unreadCount: 0,
    tags: [],
    businessUnitId: 'mock-bu-id',
  };
}

/**
 * Transfers a conversation to another agent.
 */
export async function transferConversation(
  conversationId: string,
  targetAgentId: string,
): Promise<Conversation> {
  const parsed = TransferSchema.safeParse({ conversationId, targetAgentId });
  if (!parsed.success) {
    throw new Error(`Invalid input: ${parsed.error.message}`);
  }

  // Mock API delay
  await new Promise<void>((resolve) => setTimeout(resolve, 600));

  return {
    id: conversationId,
    channel: 'whatsapp',
    customerId: 'mock-customer-id',
    customerDisplayName: 'Customer',
    customerAvatarUrl: null,
    channelHandle: '@customer',
    status: 'ongoing',
    assignedAgentId: targetAgentId,
    lastMessagePreview: '',
    lastActivityAt: new Date().toISOString(),
    unreadCount: 0,
    tags: [],
    businessUnitId: 'mock-bu-id',
  };
}

/**
 * Resolves (closes) a conversation.
 */
export async function resolveConversation(conversationId: string): Promise<Conversation> {
  const parsed = ResolveSchema.safeParse({ conversationId });
  if (!parsed.success) {
    throw new Error(`Invalid input: ${parsed.error.message}`);
  }

  // Mock API delay
  await new Promise<void>((resolve) => setTimeout(resolve, 500));

  return {
    id: conversationId,
    channel: 'whatsapp',
    customerId: 'mock-customer-id',
    customerDisplayName: 'Customer',
    customerAvatarUrl: null,
    channelHandle: '@customer',
    status: 'resolved',
    assignedAgentId: null,
    lastMessagePreview: '',
    lastActivityAt: new Date().toISOString(),
    unreadCount: 0,
    tags: [],
    businessUnitId: 'mock-bu-id',
  };
}
