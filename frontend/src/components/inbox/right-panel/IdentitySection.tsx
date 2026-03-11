import type { CustomerProfile } from '@/types/customer';
import type { Conversation } from '@/types/conversation';
import { ChannelDot } from '../shared/ChannelDot';

interface IdentitySectionProps {
  customer: CustomerProfile;
  conversation: Conversation;
}

export function IdentitySection({ customer, conversation }: IdentitySectionProps) {
  const initials = customer.displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex flex-col items-center gap-2 px-4 py-5">
      {/* Avatar with ChannelDot overlay */}
      <div className="relative inline-flex shrink-0">
        {customer.avatarUrl ? (
          <img
            src={customer.avatarUrl}
            alt={customer.displayName}
            className="h-16 w-16 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-200 text-lg font-semibold text-slate-600">
            {initials}
          </div>
        )}
        <span className="absolute bottom-0 right-0">
          <ChannelDot channel={conversation.channel} size={18} />
        </span>
      </div>

      {/* Name */}
      <p className="text-center text-lg font-semibold text-slate-900 leading-tight">
        {customer.displayName}
      </p>

      {/* Channel handle */}
      <p className="text-center text-xs text-slate-500">{conversation.channelHandle}</p>
    </div>
  );
}
