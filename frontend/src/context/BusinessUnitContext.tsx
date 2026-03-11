'use client';

import { createContext, useContext } from 'react';
import type { Channel } from '@/types/channel';

export interface BusinessUnit {
  id: string;
  name: string;
  connectedChannels: Channel[];
}

// Mock business unit for dev
const MOCK_BUSINESS_UNIT: BusinessUnit = {
  id: 'bu-001',
  name: 'Aura Wellness',
  connectedChannels: ['LINE', 'INSTAGRAM', 'FACEBOOK'],
};

const BusinessUnitContext = createContext<BusinessUnit>(MOCK_BUSINESS_UNIT);

export function BusinessUnitProvider({ children }: { children: React.ReactNode }) {
  return (
    <BusinessUnitContext.Provider value={MOCK_BUSINESS_UNIT}>
      {children}
    </BusinessUnitContext.Provider>
  );
}

export function useBusinessUnit(): BusinessUnit {
  return useContext(BusinessUnitContext);
}
