import type { Channel } from './channel';

export interface CustomerProfile {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  phone: string | null;
  email: string | null;
  location: string | null;
  channels: Array<{ channel: Channel; handle: string }>;
  tags: string[];
  agentNote: string;
  orderHistory: OrderSummary[];
}

export interface OrderSummary {
  orderId: string;
  createdAt: string;
  status: string;
  totalAmount: number;
  currency: string;
}
