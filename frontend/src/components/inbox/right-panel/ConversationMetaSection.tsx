import type { Conversation } from '@/types/conversation';
import { StatusPill } from '../shared/StatusPill';
import { ChannelDot } from '../shared/ChannelDot';
import { formatRelativeTime } from '@/lib/utils/time';

interface ConversationMetaSectionProps {
  conversation: Conversation;
}

function MetaRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="shrink-0 text-[11px] text-slate-400">{label}</span>
      <div className="flex min-w-0 items-center gap-1">{children}</div>
    </div>
  );
}

export function ConversationMetaSection({ conversation }: ConversationMetaSectionProps) {
  return (
    <div className="px-4 py-4">
      <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        Conversation
      </h3>
      <div className="flex flex-col gap-2.5">
        <MetaRow label="Status">
          <StatusPill status={conversation.status} />
        </MetaRow>

        <MetaRow label="Assigned To">
          <span className="truncate text-xs text-slate-700">
            {conversation.assignedAgentId ?? 'Unassigned'}
          </span>
        </MetaRow>

        <MetaRow label="Channel">
          <ChannelDot channel={conversation.channel} size={14} />
          <span className="truncate text-xs text-slate-700">{conversation.channel}</span>
        </MetaRow>

        <MetaRow label="Started">
          <span className="truncate text-xs text-slate-700">
            {formatRelativeTime(conversation.lastActivityAt)}
          </span>
        </MetaRow>
      </div>
    </div>
  );
}
