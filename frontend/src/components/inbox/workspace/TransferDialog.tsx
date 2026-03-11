'use client';

import { useState } from 'react';
import { useUiStore } from '@/stores/uiStore';
import { useInboxStore } from '@/stores/inboxStore';
import { transferConversation } from '@/actions/conversations';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';

interface MockAgent {
  id: string;
  name: string;
  role: string;
}

const MOCK_AGENTS: MockAgent[] = [
  { id: '550e8400-e29b-41d4-a716-446655440001', name: 'Alice Chen', role: 'Senior Agent' },
  { id: '550e8400-e29b-41d4-a716-446655440002', name: 'Bob Martínez', role: 'Agent' },
  { id: '550e8400-e29b-41d4-a716-446655440003', name: 'Carol Singh', role: 'Supervisor' },
  { id: '550e8400-e29b-41d4-a716-446655440004', name: 'David Park', role: 'Agent' },
];

/**
 * Modal dialog for transferring the selected conversation to another agent.
 * Controlled via uiStore.isTransferDialogOpen.
 */
export function TransferDialog() {
  const isOpen = useUiStore((s) => s.isTransferDialogOpen);
  const setOpen = useUiStore((s) => s.setTransferDialogOpen);
  const selectedConversationId = useInboxStore((s) => s.selectedConversationId);
  const upsertConversation = useInboxStore((s) => s.upsertConversation);

  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [isTransferring, setIsTransferring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    if (!selectedConversationId || !selectedAgentId || isTransferring) return;

    setIsTransferring(true);
    setError(null);

    try {
      const updated = await transferConversation(selectedConversationId, selectedAgentId);
      upsertConversation(updated);
      setOpen(false);
      setSelectedAgentId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transfer failed. Please try again.');
    } finally {
      setIsTransferring(false);
    }
  }

  function handleOpenChange(open: boolean) {
    // Called by base-ui when the dialog should close (Escape key, backdrop click, etc.)
    if (!open) {
      setOpen(false);
      setSelectedAgentId(null);
      setError(null);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Transfer conversation</DialogTitle>
          <DialogDescription>
            Select an agent to transfer this conversation to.
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 pb-2">
          {error && (
            <p className="mb-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>
          )}
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 overflow-hidden">
            {MOCK_AGENTS.map((agent) => (
              <li key={agent.id}>
                <button
                  type="button"
                  onClick={() => setSelectedAgentId(agent.id)}
                  disabled={isTransferring}
                  className={[
                    'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors',
                    'hover:bg-slate-50 disabled:cursor-not-allowed',
                    selectedAgentId === agent.id
                      ? 'bg-indigo-50 ring-2 ring-inset ring-indigo-500'
                      : '',
                  ].join(' ')}
                >
                  {/* Avatar placeholder */}
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-300 text-xs font-semibold text-slate-700">
                    {agent.name
                      .split(' ')
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900">
                      {agent.name}
                    </span>
                    <span className="block truncate text-[11px] text-slate-400">{agent.role}</span>
                  </span>
                  {selectedAgentId === agent.id && (
                    <span className="shrink-0 text-indigo-600" aria-hidden>
                      ✓
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <DialogFooter>
          <DialogClose
            disabled={isTransferring}
            className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </DialogClose>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selectedAgentId || isTransferring}
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isTransferring ? 'Transferring…' : 'Transfer'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
