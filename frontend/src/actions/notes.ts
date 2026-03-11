'use server';

import { z } from 'zod';

const SaveAgentNoteByCustomerSchema = z.object({
  customerId: z.string().min(1),
  note: z.string().max(10000),
});

/**
 * Persists an agent note for a given customer.
 * In production this would call the backend API.
 */
export async function saveAgentNote(customerId: string, note: string): Promise<void> {
  const parsed = SaveAgentNoteByCustomerSchema.safeParse({ customerId, note });
  if (!parsed.success) {
    throw new Error(`Invalid input: ${parsed.error.message}`);
  }

  // Mock API delay
  await new Promise<void>((resolve) => setTimeout(resolve, 400));

  console.log('[saveAgentNote] Saved note for customer', customerId, ':', note.slice(0, 80));
}
