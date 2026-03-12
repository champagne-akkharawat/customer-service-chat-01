'use client'

import { Input } from '@/components/ui/input'

interface Props {
  value: string
  onChange: (value: string) => void
}

export function SearchInput({ value, onChange }: Props) {
  return (
    <Input
      type="search"
      placeholder="Search by customer name…"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 text-sm"
    />
  )
}
