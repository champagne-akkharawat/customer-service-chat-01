import type { Conversation } from '@/types/conversation';
import { formatRelativeTime } from '@/lib/utils/time';
import { ChannelDot } from './ChannelDot';
import { StatusPill } from './StatusPill';

interface ContactCardProps {
  conversation: Conversation;
  isSelected: boolean;
  onClick?: () => void;
}

/**
 * Purely presentational card representing one conversation in a list.
 * No store reads — all data comes via props.
 */
export function ContactCard({ conversation, isSelected, onClick }: ContactCardProps) {
  const {
    customerDisplayName,
    customerAvatarUrl,
    channel,
    channelHandle,
    lastMessagePreview,
    lastActivityAt,
    status,
    unreadCount,
  } = conversation;

  // Derive initials for avatar fallback
  const initials = customerDisplayName
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${
        isSelected ? 'bg-indigo-50' : 'bg-transparent'
      }`}
      aria-pressed={isSelected}
    >
      {/* Avatar with ChannelDot overlay */}
      <div className="relative mt-0.5 shrink-0">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-300 text-sm font-semibold text-slate-700 overflow-hidden">
          {customerAvatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={customerAvatarUrl}
              alt={customerDisplayName}
              className="h-full w-full object-cover"
            />
          ) : (
            <span>{initials}</span>
          )}
        </div>
        {/* ChannelDot positioned bottom-right of avatar */}
        <span className="absolute -bottom-0.5 -right-0.5">
          <ChannelDot channel={channel} size={14} />
        </span>
      </div>

      {/* Text content */}
      <div className="min-w-0 flex-1">
        {/* Top row: name + time */}
        <div className="flex items-center justify-between gap-1">
          <span
            className={`truncate text-sm font-medium ${
              isSelected ? 'text-indigo-700' : 'text-slate-900'
            }`}
          >
            {customerDisplayName}
          </span>
          <span className="shrink-0 text-[11px] text-slate-400">
            {formatRelativeTime(lastActivityAt)}
          </span>
        </div>

        {/* Channel handle */}
        <div className="truncate text-[11px] text-slate-400">{channelHandle}</div>

        {/* Bottom row: last message preview + unread badge */}
        <div className="mt-0.5 flex items-center justify-between gap-1">
          <span className="truncate text-xs text-slate-500">{lastMessagePreview}</span>
          <div className="flex shrink-0 items-center gap-1">
            {unreadCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-500 px-1 text-[10px] font-semibold text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </div>
        </div>

        {/* Status pill */}
        <div className="mt-1">
          <StatusPill status={status} />
        </div>
      </div>
    </button>
  );
}
