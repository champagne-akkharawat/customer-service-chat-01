'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import type { Agent } from '@/lib/api/types'

interface AuthState {
  agent: Agent | null
  token: string | null
  login: (token: string, agent: Agent) => void
  logout: () => void
}

const AuthContext = createContext<AuthState>({
  agent: null,
  token: null,
  login: () => {},
  logout: () => {},
})

function readStorage<T>(key: string, parse: (v: string) => T): T | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(key)
  if (!raw) return null
  try {
    return parse(raw)
  } catch {
    localStorage.removeItem(key)
    return null
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Lazy initialisers read localStorage synchronously on the first client render,
  // preventing the token=null flash that would otherwise trigger the auth redirect.
  const [token, setToken] = useState<string | null>(() => readStorage('auth_token', (v) => v))
  const [agent, setAgent] = useState<Agent | null>(() => readStorage('auth_agent', JSON.parse))

  const login = useCallback((newToken: string, newAgent: Agent) => {
    localStorage.setItem('auth_token', newToken)
    localStorage.setItem('auth_agent', JSON.stringify(newAgent))
    setToken(newToken)
    setAgent(newAgent)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_agent')
    setToken(null)
    setAgent(null)
  }, [])

  return (
    <AuthContext.Provider value={{ agent, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
