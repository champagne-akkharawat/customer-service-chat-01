import { z } from 'zod';

export const PickUpSchema = z.object({
  conversationId: z.string().uuid(),
});

export const TransferSchema = z.object({
  conversationId: z.string().uuid(),
  targetAgentId: z.string().uuid(),
});

export const ResolveSchema = z.object({
  conversationId: z.string().uuid(),
});
