'use client';

import { createContext, useContext } from 'react';
import type { Agent } from '@/types/agent';

// Mock agent for dev
const MOCK_AGENT: Agent = {
  id: 'agent-001',
  name: 'Alex Johnson',
  email: 'alex.johnson@aura-wellness.com',
  avatarUrl: null,
  role: 'agent',
  businessUnitId: 'bu-001',
};

const AuthContext = createContext<Agent>(MOCK_AGENT);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <AuthContext.Provider value={MOCK_AGENT}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): Agent {
  return useContext(AuthContext);
}
