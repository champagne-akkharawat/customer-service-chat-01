export interface Agent {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: 'agent' | 'supervisor' | 'admin';
  businessUnitId: string;
}
