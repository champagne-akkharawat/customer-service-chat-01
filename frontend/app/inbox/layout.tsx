'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth/AuthContext'
import { AgentBar } from '@/components/layout/AgentBar'
import { InboxColumn } from '@/components/inbox/InboxColumn'
import { MyOngoingColumn } from '@/components/inbox/MyOngoingColumn'
import { useWsService } from '@/lib/ws/useWsService'

export default function InboxLayout({ children }: { children: React.ReactNode }) {
  const { token } = useAuth()
  const router = useRouter()

  useWsService()

  useEffect(() => {
    if (token === null) {
      router.replace('/login')
    }
  }, [token, router])

  if (token === null) return null

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <AgentBar />
      <div className="flex flex-1 overflow-hidden">
        <div className="w-80 shrink-0 overflow-hidden">
          <InboxColumn />
        </div>
        <div className="w-64 shrink-0 overflow-hidden">
          <MyOngoingColumn />
        </div>
        <div className="flex-1 overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  )
}
