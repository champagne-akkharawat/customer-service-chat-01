'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth/AuthContext'
import { apiFetch } from '@/lib/api/client'

export function AgentBar() {
  const { agent, token, logout } = useAuth()
  const router = useRouter()

  async function handleLogout() {
    try {
      await apiFetch('/auth/logout', { method: 'POST', token: token ?? undefined })
    } catch {
      // Best-effort logout
    }
    logout()
    router.push('/login')
  }

  return (
    <div className="flex items-center justify-between px-4 h-12 border-b bg-background shrink-0">
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
        </span>
        <span className="text-sm font-medium">{agent?.fullName ?? '—'}</span>
      </div>
      <Button variant="ghost" size="sm" onClick={handleLogout}>
        Logout
      </Button>
    </div>
  )
}
