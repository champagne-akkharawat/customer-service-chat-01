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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [agent, setAgent] = useState<Agent | null>(null)
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    const storedToken = localStorage.getItem('auth_token')
    const storedAgent = localStorage.getItem('auth_agent')
    if (storedToken && storedAgent) {
      try {
        setToken(storedToken)
        setAgent(JSON.parse(storedAgent))
      } catch {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('auth_agent')
      }
    }
  }, [])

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
