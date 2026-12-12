import { SurveyInvitation } from '../types/auth';
import { EmployeeResponse } from '../types/climate';

const INVITATIONS_STORAGE_KEY = 'climatestudio_invitations_v1';
const RESPONSES_STORAGE_KEY = 'climatestudio_employee_responses_v1';

// Seed demo invitations for the client to see realistic campaign metrics right away
const INITIAL_INVITATIONS: SurveyInvitation[] = [
  {
    id: 'INV-101',
    clientId: 'CLI-01',
    companyName: 'Corporativo InnovaTech S.A.',
    employeeEmail: 'j.perez@innovatech.com',
    employeeName: 'Juan Pérez',
    department: 'Operaciones & Producción',
    token: 'OT-INV-849201',
    status: 'completed',
    sentAt: '2026-10-14 09:00',
    completedAt: '2026-10-14 11:24',
  },
  {
    id: 'INV-102',
    clientId: 'CLI-01',
    companyName: 'Corporativo InnovaTech S.A.',
    employeeEmail: 'l.gomez@innovatech.com',
    employeeName: 'Lucía Gómez',
    department: 'Comercial & Ventas',
    token: 'OT-INV-729104',
    status: 'completed',
    sentAt: '2026-10-14 09:00',
    completedAt: '2026-10-14 14:10',
  },
  {
    id: 'INV-103',
    clientId: 'CLI-01',
    companyName: 'Corporativo InnovaTech S.A.',
    employeeEmail: 'm.ramirez@innovatech.com',
    employeeName: 'Marcos Ramírez',
    department: 'Tecnología e Infraestructura TI',
    token: 'OT-INV-394812',
    status: 'pending',
    sentAt: '2026-10-14 09:00',
  },
  {
    id: 'INV-104',
    clientId: 'CLI-01',
    companyName: 'Corporativo InnovaTech S.A.',
    employeeEmail: 's.torres@innovatech.com',
    employeeName: 'Sofía Torres',
    department: 'Administración y Finanzas',
    token: 'OT-INV-618492',
    status: 'pending',
    sentAt: '2026-10-14 09:00',
  },
  {
    id: 'INV-105',
    clientId: 'CLI-01',
    companyName: 'Corporativo InnovaTech S.A.',
    employeeEmail: 'a.morales@innovatech.com',
    employeeName: 'Alejandro Morales',
    department: 'Gestión del Talento Humano',
    token: 'OT-INV-958201',
    status: 'completed',
    sentAt: '2026-10-14 09:00',
    completedAt: '2026-10-15 08:45',
  },
];

export function getStoredInvitations(clientId?: string): SurveyInvitation[] {
  try {
    const raw = localStorage.getItem(INVITATIONS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(INVITATIONS_STORAGE_KEY, JSON.stringify(INITIAL_INVITATIONS));
      return clientId ? INITIAL_INVITATIONS.filter((i) => i.clientId === clientId) : INITIAL_INVITATIONS;
    }
    const all: SurveyInvitation[] = JSON.parse(raw);
    return clientId ? all.filter((i) => i.clientId === clientId) : all;
  } catch (e) {
    return INITIAL_INVITATIONS;
  }
}

export function saveStoredInvitations(invitations: SurveyInvitation[]): void {
  try {
    localStorage.setItem(INVITATIONS_STORAGE_KEY, JSON.stringify(invitations));
  } catch (e) {}
}

// Generate single-use token
function generateToken(): string {
  const randNum = Math.floor(100000 + Math.random() * 900000);
  return `OT-INV-${randNum}`;
}

// Create and send survey invitations
export function createAndSendInvitations(
  clientId: string,
  companyName: string,
  recipients: { email: string; name?: string; department?: string }[]
): { createdCount: number; invitations: SurveyInvitation[] } {
  const allInvitations = getStoredInvitations();
  const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
  const newInvitations: SurveyInvitation[] = [];

  for (const r of recipients) {
    const emailNorm = r.email.toLowerCase().trim();
    if (!emailNorm) continue;

    // Check if an invitation already exists for this email and client
    const existing = allInvitations.find(
      (inv) => inv.clientId === clientId && inv.employeeEmail.toLowerCase() === emailNorm
    );

    if (existing) {
      // If already pending or completed, update sentAt or keep
      continue;
    }

    const token = generateToken();
    const inv: SurveyInvitation = {
      id: `INV-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`,
      clientId,
      companyName,
      employeeEmail: emailNorm,
      employeeName: r.name?.trim() || emailNorm.split('@')[0],
      department: r.department?.trim() || 'General',
      token,
      status: 'pending',
      sentAt: now,
    };

    newInvitations.push(inv);
  }

  const updatedAll = [...newInvitations, ...allInvitations];
  saveStoredInvitations(updatedAll);

  return {
    createdCount: newInvitations.length,
    invitations: newInvitations,
  };
}

// Get single invitation by unique token
export function getInvitationByToken(token: string): SurveyInvitation | null {
  const all = getStoredInvitations();
  const trimmed = token.trim();
  const found = all.find((i) => i.token.toUpperCase() === trimmed.toUpperCase());
  return found || null;
}

// Complete survey submission - Strictly enforces one-time submission
export function completeSurveySubmission(
  token: string,
  responseData: {
    department: string;
    seniority: '<1 año' | '1-3 años' | '3-5 años' | '>5 años';
    gender?: 'F' | 'M' | 'Prefiero no decir';
    roleCategory: 'Operativo' | 'Administrativo' | 'Jefatura / Mando Medio' | 'Gerencial';
    answers: Record<number, number>;
  }
): { success: boolean; error?: string } {
  const all = getStoredInvitations();
  const invIdx = all.findIndex((i) => i.token.toUpperCase() === token.trim().toUpperCase());

  if (invIdx === -1) {
    return { success: false, error: 'Token de encuesta inválido o inexistente.' };
  }

  const inv = all[invIdx];
  if (inv.status === 'completed') {
    return {
      success: false,
      error: 'Esta encuesta ya fue completada anteriormente. Cada colaborador puede responderla únicamente una vez.',
    };
  }

  // Mark invitation as completed
  const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
  all[invIdx] = {
    ...inv,
    status: 'completed',
    completedAt: now,
  };
  saveStoredInvitations(all);

  // Store response in client's custom pool
  try {
    const rawResponses = localStorage.getItem(`${RESPONSES_STORAGE_KEY}_${inv.clientId}`);
    const responses: EmployeeResponse[] = rawResponses ? JSON.parse(rawResponses) : [];
    const newResponse: EmployeeResponse = {
      id: `EMP-SUBMIT-${Date.now().toString().slice(-5)}`,
      department: responseData.department,
      seniority: responseData.seniority,
      gender: responseData.gender || 'Prefiero no decir',
      roleCategory: responseData.roleCategory,
      answers: responseData.answers,
      submittedAt: now.split(' ')[0],
    };
    responses.push(newResponse);
    localStorage.setItem(`${RESPONSES_STORAGE_KEY}_${inv.clientId}`, JSON.stringify(responses));
  } catch (e) {
    console.error('Error saving client submitted response', e);
  }

  return { success: true };
}

// Resend reminder email to pending collaborator
export function resendReminder(invitationId: string): boolean {
  const all = getStoredInvitations();
  const idx = all.findIndex((i) => i.id === invitationId);
  if (idx !== -1 && all[idx].status === 'pending') {
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    all[idx].sentAt = `${now} (Recordatorio)`;
    saveStoredInvitations(all);
    return true;
  }
  return false;
}
