import type { ConversationStatus } from '@/types/conversation';

interface StatusPillProps {
  status: ConversationStatus;
}

const STATUS_STYLES: Record<ConversationStatus, { label: string; className: string }> = {
  waiting: {
    label: 'Waiting',
    className: 'bg-yellow-100 text-yellow-800',
  },
  ongoing: {
    label: 'Ongoing',
    className: 'bg-green-100 text-green-800',
  },
  resolved: {
    label: 'Resolved',
    className: 'bg-slate-100 text-slate-600',
  },
};

/**
 * A small pill badge indicating conversation status.
 * waiting → yellow, ongoing → green, resolved → grey.
 */
export function StatusPill({ status }: StatusPillProps) {
  const { label, className } = STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${className}`}
    >
      {label}
    </span>
  );
}
