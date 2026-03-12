'use client'

import { useEffect } from 'react'
import { useAuth } from '@/lib/auth/AuthContext'
import { initWebSocket, destroyWebSocket } from './wsService'

export function useWsService(): void {
  const { token } = useAuth()

  useEffect(() => {
    if (token) {
      initWebSocket(token)
    }
    return () => {
      destroyWebSocket()
    }
  }, [token])
}
