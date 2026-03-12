import type { Customer } from '@/lib/api/types'
import type { Conversation } from '@/lib/api/types'
import { Badge } from '@/components/ui/badge'
import { OwnershipControls } from './OwnershipControls'

interface Props {
  customer: Customer | null
  conversation: Conversation | null
}

function InfoRow({ label, value }: { label: string; value: string }) {
  if (!value) return null
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm">{value}</p>
    </div>
  )
}

export function CustomerPanel({ customer, conversation: conv }: Props) {
  if (!customer || !conv) {
    return (
      <div className="h-full border-l flex items-center justify-center">
        <p className="text-xs text-muted-foreground">No customer selected</p>
      </div>
    )
  }

  return (
    <div className="h-full border-l overflow-y-auto">
      <div className="p-4 space-y-5">
        {/* Customer identity */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-sm font-semibold">
            {customer.shortName.charAt(0)}
          </div>
          <div>
            <p className="font-semibold text-sm">{customer.fullName}</p>
            <p className="text-xs text-muted-foreground">{conv.channel.type}</p>
          </div>
        </div>

        {/* Ownership controls */}
        <OwnershipControls conversation={conv} />

        {/* Customer info */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Customer Info
          </p>
          <InfoRow label="Phone" value={customer.phone} />
          <InfoRow label="Email" value={customer.email} />
          <InfoRow label="Location" value={customer.location} />
          <div>
            <p className="text-xs text-muted-foreground">Status</p>
            <Badge variant={customer.conversationStatus === 'ongoing' ? 'default' : 'secondary'} className="text-xs mt-0.5">
              {customer.conversationStatus}
            </Badge>
          </div>
        </div>
      </div>
    </div>
  )
}
