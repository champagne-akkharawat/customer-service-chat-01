import { z } from 'zod';

export const SendMessageSchema = z.object({
  conversationId: z.string().uuid(),
  content: z.string().min(1).max(4000),
});

export const SaveAgentNoteSchema = z.object({
  conversationId: z.string().uuid(),
  note: z.string().max(10000),
});
