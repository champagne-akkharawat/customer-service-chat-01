'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth/AuthContext'
import { useStore } from '@/lib/store/useStore'
import { takeOwnership, releaseOwnership } from '@/lib/api/conversations'
import { ApiError } from '@/lib/api/client'
import type { Conversation } from '@/lib/api/types'

interface Props {
  conversation: Conversation
}

export function OwnershipControls({ conversation: conv }: Props) {
  const { agent, token } = useAuth()
  const conversationMerge = useStore((s) => s.conversationMerge)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const isMine = conv.owner?.agentId === agent?.agentId
  const isOwned = conv.owner != null
  const canTake = !isOwned || !isMine
  const canRelease = isMine

  async function handleTake() {
    if (!token) return
    setError('')
    setLoading(true)
    try {
      const updated = await takeOwnership(conv.conversationId, token)
      conversationMerge(conv.conversationId, { owner: updated.owner, status: updated.status })
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError(`Already owned by ${conv.owner?.fullName ?? 'another agent'}`)
      } else {
        setError('Failed to take ownership')
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleRelease() {
    if (!token) return
    setError('')
    setLoading(true)
    try {
      const updated = await releaseOwnership(conv.conversationId, token)
      conversationMerge(conv.conversationId, { owner: updated.owner, status: updated.status })
    } catch {
      setError('Failed to release ownership')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
        Conversation Assignment
      </p>
      <p className="text-sm">
        {conv.owner
          ? isMine
            ? 'Owned by you'
            : `Owned by ${conv.owner.fullName}`
          : 'Unassigned'}
      </p>
      {error && <p className="text-xs text-destructive">{error}</p>}
      <div className="flex gap-2">
        {canTake && (
          <Button size="sm" variant="outline" onClick={handleTake} disabled={loading}>
            Take Ownership
          </Button>
        )}
        {canRelease && (
          <Button size="sm" onClick={handleRelease} disabled={loading}>
            Release
          </Button>
        )}
      </div>
    </div>
  )
}
