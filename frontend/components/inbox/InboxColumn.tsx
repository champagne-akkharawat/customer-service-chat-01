'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth/AuthContext'
import { useStore } from '@/lib/store/useStore'
import { apiFetch } from '@/lib/api/client'
import type { Conversation } from '@/lib/api/types'
import { SearchInput } from './SearchInput'
import { ChannelFilterChip } from './ChannelFilterChip'
import { ConversationCard } from './ConversationCard'

const CHANNELS = ['LINE', 'IG', 'FB'] as const

export function InboxColumn() {
  const { token } = useAuth()
  const storeConversations = useStore((s) => s.conversations)
  const setConversations = useStore((s) => s.setConversations)

  const [search, setSearch] = useState('')
  const [channelFilter, setChannelFilter] = useState<string>('All')
  const [localConvs, setLocalConvs] = useState<Conversation[]>([])

  useEffect(() => {
    if (!token) return
    apiFetch<Conversation[]>('/conversations', { token })
      .then((data) => {
        setLocalConvs(data)
        setConversations(data)
      })
      .catch(console.error)
  }, [token, setConversations])

  // Merge WS updates from store into local list
  useEffect(() => {
    if (storeConversations.length > 0) {
      setLocalConvs(storeConversations)
    }
  }, [storeConversations])

  const filtered = localConvs.filter((c) => {
    if (channelFilter !== 'All' && c.channel.type !== channelFilter) return false
    if (search && !c.customer.fullName.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const waiting = filtered.filter((c) => c.status === 'waiting')
  const all = filtered

  return (
    <div className="flex flex-col h-full border-r">
      <div className="p-3 space-y-2 border-b">
        <SearchInput value={search} onChange={setSearch} />
        <div className="flex gap-1.5 flex-wrap">
          <ChannelFilterChip
            label="All"
            active={channelFilter === 'All'}
            onClick={() => setChannelFilter('All')}
          />
          {CHANNELS.map((ch) => (
            <ChannelFilterChip
              key={ch}
              label={ch}
              active={channelFilter === ch}
              onClick={() => setChannelFilter(ch)}
            />
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <section>
          <p className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Waiting for pickup ({waiting.length})
          </p>
          <div className="px-2 space-y-0.5">
            {waiting.map((c) => (
              <ConversationCard key={c.conversationId} conversation={c} />
            ))}
            {waiting.length === 0 && (
              <p className="px-1 py-2 text-xs text-muted-foreground">No waiting conversations</p>
            )}
          </div>
        </section>

        <section className="mt-2">
          <p className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            All chat ({all.length})
          </p>
          <div className="px-2 space-y-0.5">
            {all.map((c) => (
              <ConversationCard key={c.conversationId} conversation={c} />
            ))}
            {all.length === 0 && (
              <p className="px-1 py-2 text-xs text-muted-foreground">No conversations</p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
