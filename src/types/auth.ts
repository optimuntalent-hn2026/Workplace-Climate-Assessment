import { SurveyItem } from './climate';

export type UserRole = 'master_admin' | 'client';

export type ClientStatus = 'active' | 'suspended' | 'expired';

export type AccessDuration = '6_months' | '12_months';

export interface ClientAccount {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  ownerUid?: string;
  password: string;
  accessDuration: AccessDuration;
  startDate: string; // YYYY-MM-DD
  expirationDate: string; // YYYY-MM-DD
  status: ClientStatus;
  createdAt: string;
  lastLogin?: string;
  maxEmployees: number;
  plan: 'Clima Básico' | 'Clima Integral 360' | 'Empresarial';
  notes?: string;
  deactivationReason?: string;
  avatarUrl?: string; // Custom profile image (data URL or image URL)
  // Customization of instrument by Master Admin (preserved base 49 items)
  disabledItemIds?: number[]; // IDs from the original 49 items excluded for this client
  customItems?: SurveyItem[]; // New items created exclusively for this client
}

export interface AuthSession {
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    companyName?: string;
    clientId?: string;
    avatarUrl?: string;
  };
  token: string;
  expiresAt: string;
}

export interface SurveyInvitation {
  id: string;
  clientId: string;
  companyName: string;
  employeeEmail: string;
  employeeName?: string;
  department?: string;
  token: string;
  status: 'pending' | 'completed';
  sentAt: string;
  completedAt?: string;
}
