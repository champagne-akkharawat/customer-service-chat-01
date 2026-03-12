'use client'

import { cn } from '@/lib/utils'

interface Props {
  label: string
  active: boolean
  onClick: () => void
}

export function ChannelFilterChip({ label, active, onClick }: Props) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-3 py-1 rounded-full text-xs font-medium transition-colors',
        active
          ? 'bg-primary text-primary-foreground'
          : 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
      )}
    >
      {label}
    </button>
  )
}
