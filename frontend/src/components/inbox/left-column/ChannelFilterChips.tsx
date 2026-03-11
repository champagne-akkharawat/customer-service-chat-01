'use client';

import { useInboxStore } from '@/stores/inboxStore';
import { CHANNELS, CHANNEL_CONFIG } from '@/types/channel';
import type { Channel } from '@/types/channel';

type FilterValue = Channel | 'ALL';

const CHIPS: { value: FilterValue; label: string }[] = [
  { value: 'ALL', label: 'All' },
  ...CHANNELS.map((ch) => ({ value: ch as FilterValue, label: CHANNEL_CONFIG[ch].label })),
];

/**
 * Horizontal chips to filter the conversation list by channel.
 */
export function ChannelFilterChips() {
  const activeFilter = useInboxStore((s) => s.filters.channel);
  const setChannelFilter = useInboxStore((s) => s.setChannelFilter);

  return (
    <div className="flex gap-1 px-3 pb-2" role="group" aria-label="Channel filter">
      {CHIPS.map((chip) => {
        const isActive = activeFilter === chip.value;
        return (
          <button
            key={chip.value}
            type="button"
            onClick={() => setChannelFilter(chip.value)}
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
              isActive
                ? 'bg-indigo-100 text-indigo-700'
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
            }`}
            aria-pressed={isActive}
          >
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}
