import type { SystemEvent as SystemEventType } from '@/types/message';

interface SystemEventProps {
  event: { itemType: 'event' } & SystemEventType;
}

/**
 * Renders a system event as a centered pill in the thread.
 * Used for agent pickup, transfer, resolved, and conversation started events.
 */
export function SystemEvent({ event }: SystemEventProps) {
  return (
    <div className="flex justify-center py-1">
      <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] text-slate-500">
        {event.description}
      </span>
    </div>
  );
}
