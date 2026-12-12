import { ClientAccount, AuthSession, AccessDuration, ClientStatus } from '../types/auth';

const CLIENTS_STORAGE_KEY = 'climatestudio_clients_v1';
const SESSION_STORAGE_KEY = 'climatestudio_session_v1';
const RESET_CODES_STORAGE_KEY = 'climatestudio_reset_codes_v1';

export const MASTER_ADMIN_CREDENTIALS = {
  id: 'ADMIN-001',
  name: 'Administrador Maestro DO',
  email: 'optimuntalent@gmail.com',
  password: 'MasterAdmin#2026',
};

// Check if master admin password was updated locally
export function getMasterAdminPassword(): string {
  try {
    const custom = localStorage.getItem('climatestudio_admin_pwd');
    return custom || MASTER_ADMIN_CREDENTIALS.password;
  } catch (e) {
    return MASTER_ADMIN_CREDENTIALS.password;
  }
}

export function setMasterAdminPassword(newPwd: string): void {
  try {
    localStorage.setItem('climatestudio_admin_pwd', newPwd);
  } catch (e) {}
}

// Calculate date offset (6 months or 12 months)
export function calculateExpirationDate(startDateStr: string, duration: AccessDuration): string {
  const date = new Date(startDateStr);
  if (duration === '6_months') {
    date.setMonth(date.getMonth() + 6);
  } else {
    date.setFullYear(date.getFullYear() + 1);
  }
  return date.toISOString().split('T')[0];
}

// Days remaining until expiration
export function getDaysRemaining(expirationDateStr: string): number {
  const now = new Date().getTime();
  const exp = new Date(expirationDateStr).getTime();
  const diffDays = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
  return diffDays;
}

// Initial mock clients
const INITIAL_CLIENTS: ClientAccount[] = [
  {
    id: 'CLI-01',
    companyName: 'Corporativo InnovaTech S.A.',
    contactName: 'Lic. Mariana Fernández',
    email: 'rh@innovatech.com',
    password: 'ClienteInnova!2026',
    accessDuration: '12_months',
    startDate: '2026-10-01',
    expirationDate: '2027-10-01',
    status: 'active',
    createdAt: '2026-10-01',
    lastLogin: '2026-10-16 09:30',
    maxEmployees: 250,
    plan: 'Clima Integral 360',
    notes: 'Cuenta corporativa con acceso a los 4 modos y consultor IA.',
  },
  {
    id: 'CLI-02',
    companyName: 'Manufacturas del Pacífico S.A. de C.V.',
    contactName: 'Ing. Carlos Mendoza',
    email: 'talento@manufacpacifico.com',
    password: 'Pacifico2026*',
    accessDuration: '6_months',
    startDate: '2026-08-15',
    expirationDate: '2027-02-15',
    status: 'active',
    createdAt: '2026-08-15',
    lastLogin: '2026-10-12 14:15',
    maxEmployees: 500,
    plan: 'Empresarial',
    notes: 'Planta industrial con evaluación presencial y digital.',
  },
  {
    id: 'CLI-03',
    companyName: 'Logística & Distribución Global S.A.',
    contactName: 'Lic. Roberto Alvarado',
    email: 'rrhh@logisticaglobal.com',
    password: 'Logistica2026#',
    accessDuration: '6_months',
    startDate: '2026-01-10',
    expirationDate: '2026-07-10',
    status: 'suspended',
    deactivationReason: 'Baja administrativa por vencimiento de contrato y falta de renovación.',
    createdAt: '2026-01-10',
    lastLogin: '2026-07-02 11:00',
    maxEmployees: 100,
    plan: 'Clima Básico',
    notes: 'Acceso revocado por el Administrador Maestro.',
  },
];

export function getStoredClients(): ClientAccount[] {
  try {
    const raw = localStorage.getItem(CLIENTS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(CLIENTS_STORAGE_KEY, JSON.stringify(INITIAL_CLIENTS));
      return INITIAL_CLIENTS;
    }
    const clients: ClientAccount[] = JSON.parse(raw);
    // Refresh expired status dynamically
    return clients.map((c) => {
      if (c.status === 'active' && getDaysRemaining(c.expirationDate) < 0) {
        return { ...c, status: 'expired' as ClientStatus };
      }
      return c;
    });
  } catch (e) {
    console.error('Error loading clients from localStorage', e);
    return INITIAL_CLIENTS;
  }
}

export function saveStoredClients(clients: ClientAccount[]): void {
  try {
    localStorage.setItem(CLIENTS_STORAGE_KEY, JSON.stringify(clients));
  } catch (e) {
    console.error('Error saving clients to localStorage', e);
  }
}

export function registerNewClient(data: {
  companyName: string;
  contactName: string;
  email: string;
  password?: string;
  accessDuration: AccessDuration;
  maxEmployees?: number;
  plan?: 'Clima Básico' | 'Clima Integral 360' | 'Empresarial';
  notes?: string;
}): ClientAccount {
  const clients = getStoredClients();
  const today = new Date().toISOString().split('T')[0];
  const expirationDate = calculateExpirationDate(today, data.accessDuration);
  const newId = `CLI-${String(clients.length + 1).padStart(2, '0')}`;

  const generatedPassword = data.password && data.password.trim().length >= 6
    ? data.password.trim()
    : `Clima${Math.floor(1000 + Math.random() * 9000)}!`;

  const newClient: ClientAccount = {
    id: newId,
    companyName: data.companyName,
    contactName: data.contactName,
    email: data.email.toLowerCase().trim(),
    password: generatedPassword,
    accessDuration: data.accessDuration,
    startDate: today,
    expirationDate,
    status: 'active',
    createdAt: today,
    maxEmployees: data.maxEmployees || 150,
    plan: data.plan || 'Clima Integral 360',
    notes: data.notes || '',
  };

  const updated = [newClient, ...clients];
  saveStoredClients(updated);
  return newClient;
}

export function updateClientStatus(
  clientId: string,
  newStatus: ClientStatus,
  reason?: string
): ClientAccount[] {
  const clients = getStoredClients();
  const updated = clients.map((c) => {
    if (c.id === clientId) {
      return {
        ...c,
        status: newStatus,
        deactivationReason: newStatus === 'suspended' ? (reason || 'Dado de baja por el Administrador Maestro') : undefined,
      };
    }
    return c;
  });
  saveStoredClients(updated);
  return updated;
}

export function renewClientAccess(
  clientId: string,
  additionalDuration: AccessDuration
): ClientAccount[] {
  const clients = getStoredClients();
  const today = new Date().toISOString().split('T')[0];

  const updated = clients.map((c) => {
    if (c.id === clientId) {
      // Calculate from today or current expiration, whichever is later
      const baseDate = new Date(c.expirationDate) > new Date(today) ? c.expirationDate : today;
      const newExp = calculateExpirationDate(baseDate, additionalDuration);
      return {
        ...c,
        accessDuration: additionalDuration,
        expirationDate: newExp,
        status: 'active' as ClientStatus,
        deactivationReason: undefined,
      };
    }
    return c;
  });
  saveStoredClients(updated);
  return updated;
}

export function deleteClientAccount(clientId: string): ClientAccount[] {
  const clients = getStoredClients().filter((c) => c.id !== clientId);
  saveStoredClients(clients);
  return clients;
}

// Customization of instrument per client (Preserving base 49 items)
export function updateClientInstrument(
  clientId: string,
  disabledItemIds: number[],
  customItems: any[]
): ClientAccount[] {
  const clients = getStoredClients();
  const updated = clients.map((c) => {
    if (c.id === clientId) {
      return {
        ...c,
        disabledItemIds,
        customItems,
      };
    }
    return c;
  });
  saveStoredClients(updated);
  return updated;
}

export function resetClientInstrumentToDefault(clientId: string): ClientAccount[] {
  const clients = getStoredClients();
  const updated = clients.map((c) => {
    if (c.id === clientId) {
      return {
        ...c,
        disabledItemIds: [],
        customItems: [],
      };
    }
    return c;
  });
  saveStoredClients(updated);
  return updated;
}

// Update client profile (Contact name, email, password, avatar image)
export function updateClientProfile(
  clientId: string,
  updates: {
    contactName?: string;
    email?: string;
    password?: string;
    avatarUrl?: string;
  }
): { success: boolean; client?: ClientAccount; error?: string } {
  const clients = getStoredClients();
  const idx = clients.findIndex((c) => c.id === clientId);
  if (idx === -1) {
    return { success: false, error: 'No se encontró la cuenta de cliente.' };
  }

  const client = clients[idx];
  const updatedClient: ClientAccount = {
    ...client,
    contactName: updates.contactName !== undefined ? updates.contactName.trim() : client.contactName,
    email: updates.email !== undefined ? updates.email.toLowerCase().trim() : client.email,
    password: updates.password && updates.password.trim().length >= 6 ? updates.password.trim() : client.password,
    avatarUrl: updates.avatarUrl !== undefined ? updates.avatarUrl : client.avatarUrl,
  };

  clients[idx] = updatedClient;
  saveStoredClients(clients);

  // If this client is currently logged in, sync active session too
  const currentSession = getCurrentSession();
  if (currentSession && (currentSession.user.clientId === clientId || currentSession.user.email === client.email)) {
    const updatedSession: AuthSession = {
      ...currentSession,
      user: {
        ...currentSession.user,
        name: updatedClient.contactName,
        email: updatedClient.email,
        avatarUrl: updatedClient.avatarUrl,
      },
    };
    setAuthSession(updatedSession);
  }

  return { success: true, client: updatedClient };
}

export function getCurrentSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

export function setAuthSession(session: AuthSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch (e) {
    console.error('Error saving session', e);
  }
}

export function authenticateUser(
  email: string,
  password: string,
  targetPortal: 'admin' | 'client'
): { success: boolean; session?: AuthSession; error?: string } {
  const normalizedEmail = email.toLowerCase().trim();
  const currentAdminPassword = getMasterAdminPassword();

  // Check Master Admin
  if (targetPortal === 'admin') {
    if (
      normalizedEmail === MASTER_ADMIN_CREDENTIALS.email.toLowerCase() &&
      password === currentAdminPassword
    ) {
      const session: AuthSession = {
        user: {
          id: MASTER_ADMIN_CREDENTIALS.id,
          name: MASTER_ADMIN_CREDENTIALS.name,
          email: MASTER_ADMIN_CREDENTIALS.email,
          role: 'master_admin',
        },
        token: `admin-token-${Date.now()}`,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      };
      setAuthSession(session);
      return { success: true, session };
    }
    return { success: false, error: 'Credenciales inválidas para el Administrador Maestro.' };
  }

  // Check Client Portal
  const clients = getStoredClients();
  const client = clients.find(
    (c) => c.email.toLowerCase() === normalizedEmail && c.password === password
  );

  if (!client) {
    return { success: false, error: 'Correo o contraseña de cliente incorrectos.' };
  }

  if (client.status === 'suspended') {
    return {
      success: false,
      error: `Acceso restringido: Esta cuenta de cliente fue dada de baja. Motivo: ${client.deactivationReason || 'Consulte al Administrador Maestro.'}`,
    };
  }

  if (client.status === 'expired' || getDaysRemaining(client.expirationDate) < 0) {
    return {
      success: false,
      error: `Licencia vencida el ${client.expirationDate}. Su acceso de ${client.accessDuration === '6_months' ? '6 meses' : '1 año'} ha expirado. Contacte a soporte para renovar.`,
    };
  }

  // Update last login
  client.lastLogin = new Date().toISOString().replace('T', ' ').slice(0, 16);
  saveStoredClients(clients);

  const session: AuthSession = {
    user: {
      id: client.id,
      name: client.contactName,
      email: client.email,
      role: 'client',
      companyName: client.companyName,
      clientId: client.id,
      avatarUrl: client.avatarUrl,
    },
    token: `client-token-${Date.now()}`,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  };

  setAuthSession(session);
  return { success: true, session };
}

// Password Recovery Structures & Functions
export interface PasswordResetTicket {
  email: string;
  code: string;
  userType: 'master_admin' | 'client';
  userName: string;
  companyName?: string;
  createdAt: string;
}

export function requestPasswordReset(email: string): {
  success: boolean;
  ticket?: PasswordResetTicket;
  error?: string;
} {
  const normalizedEmail = email.toLowerCase().trim();

  // 1. Is Master Admin?
  if (normalizedEmail === MASTER_ADMIN_CREDENTIALS.email.toLowerCase()) {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const ticket: PasswordResetTicket = {
      email: normalizedEmail,
      code,
      userType: 'master_admin',
      userName: MASTER_ADMIN_CREDENTIALS.name,
      createdAt: new Date().toISOString(),
    };
    saveResetTicket(ticket);
    return { success: true, ticket };
  }

  // 2. Is Client?
  const clients = getStoredClients();
  const client = clients.find((c) => c.email.toLowerCase() === normalizedEmail);

  if (client) {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const ticket: PasswordResetTicket = {
      email: normalizedEmail,
      code,
      userType: 'client',
      userName: client.contactName,
      companyName: client.companyName,
      createdAt: new Date().toISOString(),
    };
    saveResetTicket(ticket);
    return { success: true, ticket };
  }

  return {
    success: false,
    error: `No se encontró ningún usuario registrado con el correo: ${email}. Verifique la dirección.`,
  };
}

function saveResetTicket(ticket: PasswordResetTicket): void {
  try {
    const tickets = getStoredTickets();
    tickets[ticket.email] = ticket;
    localStorage.setItem(RESET_CODES_STORAGE_KEY, JSON.stringify(tickets));
  } catch (e) {}
}

function getStoredTickets(): Record<string, PasswordResetTicket> {
  try {
    const raw = localStorage.getItem(RESET_CODES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

export function resetPasswordWithCode(
  email: string,
  code: string,
  newPassword: string
): { success: boolean; error?: string } {
  const normalizedEmail = email.toLowerCase().trim();
  const tickets = getStoredTickets();
  const ticket = tickets[normalizedEmail];

  if (!ticket || ticket.code !== code.trim()) {
    return { success: false, error: 'Código de verificación incorrecto o expirado.' };
  }

  if (ticket.userType === 'master_admin') {
    setMasterAdminPassword(newPassword.trim());
    delete tickets[normalizedEmail];
    localStorage.setItem(RESET_CODES_STORAGE_KEY, JSON.stringify(tickets));
    return { success: true };
  }

  // Client password reset
  const clients = getStoredClients();
  const clientIdx = clients.findIndex((c) => c.email.toLowerCase() === normalizedEmail);
  if (clientIdx !== -1) {
    clients[clientIdx].password = newPassword.trim();
    saveStoredClients(clients);
    delete tickets[normalizedEmail];
    localStorage.setItem(RESET_CODES_STORAGE_KEY, JSON.stringify(tickets));
    return { success: true };
  }

  return { success: false, error: 'No se encontró la cuenta para actualizar.' };
}

