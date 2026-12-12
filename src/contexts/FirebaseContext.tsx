import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  writeBatch,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  MASTER_ADMIN_EMAIL,
  OperationType,
  handleFirestoreError,
  BLUEPRINT_LIMITS,
  clampStr,
  normalizeEmail,
  sanitizeFirestoreId,
} from '../firebase';
import { ClientAccount, AccessDuration, ClientStatus, SurveyInvitation } from '../types/auth';
import { EmployeeResponse, ActionPlanItem, SurveyItem } from '../types/climate';
import { getStoredClients, calculateExpirationDate } from '../utils/authStore';
import { getStoredInvitations } from '../utils/surveyCampaignStore';
import { PLANES_ACCION_INICIALES } from '../data/instrumentoOficial';

interface FirebaseContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  isMasterAdmin: boolean;
  isGoogleSigningIn: boolean;
  cloudClients: ClientAccount[];
  cloudLoaded: boolean;
  cloudError: string | null;
  signInWithGoogle: () => Promise<User | null>;
  signOutFirebase: () => Promise<void>;
  refreshClientsFromCloud: () => Promise<ClientAccount[]>;
  seedInitialDemoToCloud: () => Promise<{ seeded: number }>;
  createClientCloud: (data: {
    companyName: string;
    contactName: string;
    email: string;
    accessDuration: AccessDuration;
    maxEmployees?: number;
    plan?: 'Clima Básico' | 'Clima Integral 360' | 'Empresarial';
    notes?: string;
  }) => Promise<ClientAccount | null>;
  updateClientStatusCloud: (clientId: string, newStatus: ClientStatus, reason?: string) => Promise<void>;
  renewClientAccessCloud: (clientId: string, additionalDuration: AccessDuration) => Promise<void>;
  deleteClientCloud: (clientId: string) => Promise<void>;
  updateClientInstrumentCloud: (
    clientId: string,
    disabledItemIds: number[],
    customItems: SurveyItem[]
  ) => Promise<void>;
  updateClientProfileCloud: (
    clientId: string,
    updates: { contactName?: string; email?: string; avatarUrl?: string }
  ) => Promise<void>;
  fetchInvitationsCloud: (clientId: string) => Promise<SurveyInvitation[]>;
  createInvitationsCloud: (
    clientId: string,
    companyName: string,
    recipients: { email: string; name?: string; department?: string }[]
  ) => Promise<SurveyInvitation[]>;
  resendInvitationCloud: (clientId: string, invitationId: string, newSentAt: string) => Promise<void>;
  lookupInvitationByTokenCloud: (clientId: string, token: string) => Promise<SurveyInvitation | null>;
  submitSurveyResponseAtomicCloud: (
    clientId: string,
    invitation: SurveyInvitation,
    responseData: {
      department: string;
      seniority: '<1 año' | '1-3 años' | '3-5 años' | '>5 años';
      gender?: 'F' | 'M' | 'Prefiero no decir';
      roleCategory: 'Operativo' | 'Administrativo' | 'Jefatura / Mando Medio' | 'Gerencial';
      answers: Record<number, number>;
    }
  ) => Promise<void>;
  fetchResponsesCloud: (clientId: string) => Promise<EmployeeResponse[]>;
  fetchActionPlansCloud: (clientId: string) => Promise<ActionPlanItem[]>;
  saveActionPlanCloud: (clientId: string, item: ActionPlanItem, isNew: boolean) => Promise<void>;
  deleteActionPlanCloud: (clientId: string, planId: string) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function formatTsDate(ts: unknown, fallback: string): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString().split('T')[0];
  }
  return fallback;
}

function mapDocToClient(docId: string, data: Record<string, any>): ClientAccount {
  return {
    id: data.id || docId,
    companyName: data.companyName || '',
    contactName: data.contactName || '',
    email: data.email || '',
    password: '', // Passwords are never stored in Firestore
    accessDuration: data.accessDuration || '12_months',
    startDate: data.startDate || '',
    expirationDate: data.expirationDate || '',
    status: data.status || 'active',
    createdAt: formatTsDate(data.createdAt, data.startDate || ''),
    maxEmployees: typeof data.maxEmployees === 'number' ? data.maxEmployees : 150,
    plan: data.plan || 'Clima Integral 360',
    notes: data.notes || '',
    deactivationReason: data.deactivationReason,
    avatarUrl: data.avatarUrl,
    disabledItemIds: Array.isArray(data.disabledItemIds) ? data.disabledItemIds : [],
    customItems: Array.isArray(data.customItems) ? data.customItems : [],
  };
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState<boolean>(false);
  const [cloudClients, setCloudClients] = useState<ClientAccount[]>([]);
  const [cloudLoaded, setCloudLoaded] = useState<boolean>(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  const isMasterAdmin = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()
  );

  // Ensure split user profile & admin registry doc after verified Google sign-in
  const syncUserIdentityDocs = useCallback(async (user: User, matchedClientId?: string) => {
    if (!user.emailVerified || !user.email) return;
    const uid = sanitizeFirestoreId(user.uid);
    const email = normalizeEmail(user.email);
    const displayName = clampStr(user.displayName || email.split('@')[0], BLUEPRINT_LIMITS.nameMaxLength);
    const adminMatch = email === MASTER_ADMIN_EMAIL.toLowerCase();

    try {
      // 1. Write /admins/{uid} if Master Admin
      if (adminMatch) {
        const adminRef = doc(db, 'admins', uid);
        const adminSnap = await getDoc(adminRef);
        if (!adminSnap.exists()) {
          await setDoc(adminRef, {
            uid,
            email,
            name: displayName,
            createdAt: serverTimestamp(),
          });
        }
      }

      // 2. Write non-PII /users/{uid}
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        await setDoc(userRef, {
          uid,
          displayName,
          role: adminMatch ? 'master_admin' : 'client',
          ...(matchedClientId ? { clientId: sanitizeFirestoreId(matchedClientId) } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (matchedClientId && userSnap.data()?.clientId !== matchedClientId) {
        await updateDoc(userRef, {
          clientId: sanitizeFirestoreId(matchedClientId),
          updatedAt: serverTimestamp(),
        });
      }

      // 3. Write strictly isolated PII /users/{uid}/private/info
      const privateRef = doc(db, 'users', uid, 'private', 'info');
      const privateSnap = await getDoc(privateRef);
      if (!privateSnap.exists()) {
        await setDoc(privateRef, {
          uid,
          email,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      // Non-fatal during initial sync unless surfaced; report structured error
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  }, []);

  const refreshClientsFromCloud = useCallback(async (): Promise<ClientAccount[]> => {
    const user = auth.currentUser;
    if (!user || !user.emailVerified || !user.email) return [];

    const email = normalizeEmail(user.email);
    const adminMatch = email === MASTER_ADMIN_EMAIL.toLowerCase();
    const path = 'clients';

    try {
      let mapped: ClientAccount[] = [];
      if (adminMatch) {
        const q = query(collection(db, path), limit(50));
        const snap = await getDocs(q);
        mapped = snap.docs.map((d) => mapDocToClient(d.id, d.data()));
      } else {
        // Scoped queries matching firestore.rules allow list
        const byEmailQ = query(
          collection(db, path),
          where('email', '==', email),
          limit(10)
        );
        const byUidQ = query(
          collection(db, path),
          where('ownerUid', '==', user.uid),
          limit(10)
        );
        const [emailSnap, uidSnap] = await Promise.all([getDocs(byEmailQ), getDocs(byUidQ)]);
        const mergedMap = new Map<string, ClientAccount>();
        emailSnap.docs.forEach((d) => mergedMap.set(d.id, mapDocToClient(d.id, d.data())));
        uidSnap.docs.forEach((d) => mergedMap.set(d.id, mapDocToClient(d.id, d.data())));
        mapped = Array.from(mergedMap.values());

        // Claim ownerUid once if matched by email and ownerUid is absent
        for (const d of emailSnap.docs) {
          const data = d.data();
          if (!data.ownerUid && data.status === 'active') {
            await updateDoc(doc(db, 'clients', d.id), {
              ownerUid: user.uid,
              updatedAt: serverTimestamp(),
            });
          }
        }
      }

      setCloudClients(mapped);
      setCloudLoaded(true);
      setCloudError(null);
      return mapped;
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : String(err));
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }, []);

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (user && user.emailVerified) {
        try {
          const clients = await refreshClientsFromCloud();
          await syncUserIdentityDocs(user, clients[0]?.id);
        } catch (err) {
          console.error('Error hydrating Firebase workspace after auth:', err);
        }
      } else {
        setCloudClients([]);
        setCloudLoaded(false);
      }
    });

    return unsubscribe;
  }, [refreshClientsFromCloud, syncUserIdentityDocs]);

  const signInWithGoogle = async (): Promise<User | null> => {
    setIsGoogleSigningIn(true);
    setCloudError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (err: any) {
      const msg = err?.message || 'No se pudo completar el inicio de sesión con Google.';
      setCloudError(msg);
      return null;
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  const signOutFirebase = async (): Promise<void> => {
    await firebaseSignOut(auth);
    setCloudClients([]);
    setCloudLoaded(false);
  };

  // Explicit user-triggered demo seeding (<= 10 docs, never auto-runs on mount)
  const seedInitialDemoToCloud = async (): Promise<{ seeded: number }> => {
    const user = auth.currentUser;
    if (!user || !user.emailVerified || user.email?.toLowerCase() !== MASTER_ADMIN_EMAIL.toLowerCase()) {
      throw new Error('Solo el Administrador Maestro verificado puede inicializar datos en Firestore.');
    }

    const demoClients = getStoredClients().slice(0, 3);
    const batch = writeBatch(db);
    let count = 0;

    for (const c of demoClients) {
      const cId = sanitizeFirestoreId(c.id);
      const clientRef = doc(db, 'clients', cId);
      batch.set(clientRef, {
        id: cId,
        companyName: clampStr(c.companyName, BLUEPRINT_LIMITS.companyNameMaxLength),
        contactName: clampStr(c.contactName, BLUEPRINT_LIMITS.nameMaxLength),
        email: normalizeEmail(c.email),
        accessDuration: c.accessDuration,
        startDate: c.startDate,
        expirationDate: c.expirationDate,
        status: c.status,
        maxEmployees: Math.max(1, Math.min(100000, Math.round(c.maxEmployees || 150))),
        plan: c.plan,
        notes: clampStr(c.notes || '', BLUEPRINT_LIMITS.notesMaxLength),
        ...(c.deactivationReason
          ? { deactivationReason: clampStr(c.deactivationReason, BLUEPRINT_LIMITS.deactivationReasonMaxLength) }
          : {}),
        disabledItemIds: Array.isArray(c.disabledItemIds) ? c.disabledItemIds.slice(0, 100) : [],
        customItems: Array.isArray(c.customItems) ? c.customItems.slice(0, 50) : [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count++;
    }

    // Seed up to 3 sample invitations for CLI-01 & 2 sample action plans (total <= 10 docs)
    const sampleInvs = getStoredInvitations('CLI-01').slice(0, 3);
    for (const inv of sampleInvs) {
      const invId = sanitizeFirestoreId(inv.id);
      const invRef = doc(db, 'clients', 'CLI-01', 'invitations', invId);
      batch.set(invRef, {
        id: invId,
        clientId: 'CLI-01',
        companyName: clampStr(inv.companyName, BLUEPRINT_LIMITS.companyNameMaxLength),
        employeeEmail: normalizeEmail(inv.employeeEmail),
        employeeName: clampStr(inv.employeeName || '', BLUEPRINT_LIMITS.nameMaxLength),
        department: clampStr(inv.department || 'General', BLUEPRINT_LIMITS.nameMaxLength),
        token: clampStr(inv.token, BLUEPRINT_LIMITS.tokenMaxLength),
        status: inv.status,
        sentAt: clampStr(inv.sentAt, 64),
        ...(inv.completedAt ? { completedAt: clampStr(inv.completedAt, 64) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count++;
    }

    const samplePlans = PLANES_ACCION_INICIALES.slice(0, 2);
    for (const p of samplePlans) {
      const planId = sanitizeFirestoreId(p.id);
      const planRef = doc(db, 'clients', 'CLI-01', 'actionPlans', planId);
      batch.set(planRef, {
        id: planId,
        clientId: 'CLI-01',
        dimension: clampStr(p.dimension, BLUEPRINT_LIMITS.nameMaxLength),
        ...(typeof p.itemId === 'number' ? { itemId: Math.round(p.itemId) } : {}),
        priority: p.priority,
        activity: clampStr(p.activity, BLUEPRINT_LIMITS.activityMaxLength),
        objective: clampStr(p.objective, BLUEPRINT_LIMITS.objectiveMaxLength),
        responsible: clampStr(p.responsible, BLUEPRINT_LIMITS.responsibleMaxLength),
        startDate: p.startDate,
        endDate: p.endDate,
        progress: Math.max(0, Math.min(100, Math.round(p.progress))),
        phase: p.phase,
        kpi: clampStr(p.kpi || '', BLUEPRINT_LIMITS.kpiMaxLength),
        resources: clampStr(p.resources || '', BLUEPRINT_LIMITS.resourcesMaxLength),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count++;
    }

    try {
      await batch.commit();
      await refreshClientsFromCloud();
      return { seeded: count };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'clients');
    }
  };

  const createClientCloud: FirebaseContextValue['createClientCloud'] = async (data) => {
    if (!auth.currentUser) return null;
    const today = new Date().toISOString().split('T')[0];
    const expirationDate = calculateExpirationDate(today, data.accessDuration);
    const clientId = sanitizeFirestoreId(`CLI-${Date.now().toString().slice(-6)}`);
    const path = `clients/${clientId}`;

    const payload = {
      id: clientId,
      companyName: clampStr(data.companyName, BLUEPRINT_LIMITS.companyNameMaxLength),
      contactName: clampStr(data.contactName, BLUEPRINT_LIMITS.nameMaxLength),
      email: normalizeEmail(data.email),
      accessDuration: data.accessDuration,
      startDate: today,
      expirationDate,
      status: 'active' as ClientStatus,
      maxEmployees: Math.max(1, Math.min(100000, Math.round(data.maxEmployees || 150))),
      plan: data.plan || 'Clima Integral 360',
      notes: clampStr(data.notes || '', BLUEPRINT_LIMITS.notesMaxLength),
      disabledItemIds: [] as number[],
      customItems: [] as SurveyItem[],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'clients', clientId), payload);
      await refreshClientsFromCloud();
      return mapDocToClient(clientId, { ...payload, createdAt: today });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const updateClientStatusCloud = async (
    clientId: string,
    newStatus: ClientStatus,
    reason?: string
  ) => {
    if (!auth.currentUser) return;
    const cId = sanitizeFirestoreId(clientId);
    const path = `clients/${cId}`;
    try {
      await updateDoc(doc(db, 'clients', cId), {
        status: newStatus,
        deactivationReason:
          newStatus === 'suspended'
            ? clampStr(reason || 'Dado de baja por el Administrador Maestro.', BLUEPRINT_LIMITS.deactivationReasonMaxLength)
            : '',
        updatedAt: serverTimestamp(),
      });
      await refreshClientsFromCloud();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const renewClientAccessCloud = async (
    clientId: string,
    additionalDuration: AccessDuration
  ) => {
    if (!auth.currentUser) return;
    const cId = sanitizeFirestoreId(clientId);
    const path = `clients/${cId}`;
    const existingClient = cloudClients.find((c) => c.id === cId);
    const today = new Date().toISOString().split('T')[0];
    const baseDate =
      existingClient && new Date(existingClient.expirationDate) > new Date(today)
        ? existingClient.expirationDate
        : today;
    const newExp = calculateExpirationDate(baseDate, additionalDuration);

    try {
      await updateDoc(doc(db, 'clients', cId), {
        accessDuration: additionalDuration,
        expirationDate: newExp,
        status: 'active',
        deactivationReason: '',
        updatedAt: serverTimestamp(),
      });
      await refreshClientsFromCloud();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteClientCloud = async (clientId: string) => {
    if (!auth.currentUser) return;
    const cId = sanitizeFirestoreId(clientId);
    const path = `clients/${cId}`;
    try {
      await deleteDoc(doc(db, 'clients', cId));
      await refreshClientsFromCloud();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const updateClientInstrumentCloud = async (
    clientId: string,
    disabledItemIds: number[],
    customItems: SurveyItem[]
  ) => {
    if (!auth.currentUser) return;
    const cId = sanitizeFirestoreId(clientId);
    const path = `clients/${cId}`;
    try {
      await updateDoc(doc(db, 'clients', cId), {
        disabledItemIds: disabledItemIds.slice(0, BLUEPRINT_LIMITS.disabledItemsMaxCount),
        customItems: customItems.slice(0, BLUEPRINT_LIMITS.customItemsMaxCount),
        updatedAt: serverTimestamp(),
      });
      await refreshClientsFromCloud();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const updateClientProfileCloud = async (
    clientId: string,
    updates: { contactName?: string; email?: string; avatarUrl?: string }
  ) => {
    if (!auth.currentUser) return;
    const cId = sanitizeFirestoreId(clientId);
    const path = `clients/${cId}`;
    const patch: Record<string, any> = { updatedAt: serverTimestamp() };

    if (updates.contactName !== undefined) {
      patch.contactName = clampStr(updates.contactName, BLUEPRINT_LIMITS.nameMaxLength);
    }
    if (updates.email !== undefined) {
      patch.email = normalizeEmail(updates.email);
    }
    if (updates.avatarUrl !== undefined) {
      if (updates.avatarUrl.length > BLUEPRINT_LIMITS.avatarUrlMaxLength) {
        throw new Error('La imagen comprimida supera el límite permitido para almacenamiento en Firestore.');
      }
      patch.avatarUrl = updates.avatarUrl;
    }

    try {
      await updateDoc(doc(db, 'clients', cId), patch);
      await refreshClientsFromCloud();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const fetchInvitationsCloud = async (clientId: string): Promise<SurveyInvitation[]> => {
    if (!auth.currentUser) return [];
    const cId = sanitizeFirestoreId(clientId);
    const path = `clients/${cId}/invitations`;
    try {
      const q = query(collection(db, path), limit(200));
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          clientId: data.clientId || cId,
          companyName: data.companyName || '',
          employeeEmail: data.employeeEmail || '',
          employeeName: data.employeeName,
          department: data.department,
          token: data.token || '',
          status: data.status || 'pending',
          sentAt: data.sentAt || '',
          completedAt: data.completedAt,
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  };

  const createInvitationsCloud = async (
    clientId: string,
    companyName: string,
    recipients: { email: string; name?: string; department?: string }[]
  ): Promise<SurveyInvitation[]> => {
    if (!auth.currentUser) return [];
    const cId = sanitizeFirestoreId(clientId);
    const path = `clients/${cId}/invitations`;
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const batch = writeBatch(db);
    const created: SurveyInvitation[] = [];

    for (const r of recipients.slice(0, 50)) {
      const emailNorm = normalizeEmail(r.email);
      if (!emailNorm || !emailNorm.includes('@')) continue;

      const invId = sanitizeFirestoreId(
        `INV-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`
      );
      const token = `OT-INV-${Math.floor(100000 + Math.random() * 900000)}`;
      const empName = clampStr(r.name || emailNorm.split('@')[0], BLUEPRINT_LIMITS.nameMaxLength);
      const dept = clampStr(r.department || 'General', BLUEPRINT_LIMITS.nameMaxLength);

      const docData = {
        id: invId,
        clientId: cId,
        companyName: clampStr(companyName, BLUEPRINT_LIMITS.companyNameMaxLength),
        employeeEmail: emailNorm,
        employeeName: empName,
        department: dept,
        token,
        status: 'pending' as const,
        sentAt: now,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      batch.set(doc(db, path, invId), docData);
      created.push({
        id: invId,
        clientId: cId,
        companyName: docData.companyName,
        employeeEmail: emailNorm,
        employeeName: empName,
        department: dept,
        token,
        status: 'pending',
        sentAt: now,
      });
    }

    try {
      if (created.length > 0) {
        await batch.commit();
      }
      return created;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const resendInvitationCloud = async (
    clientId: string,
    invitationId: string,
    newSentAt: string
  ) => {
    if (!auth.currentUser) return;
    const cId = sanitizeFirestoreId(clientId);
    const iId = sanitizeFirestoreId(invitationId);
    const path = `clients/${cId}/invitations/${iId}`;
    try {
      await updateDoc(doc(db, 'clients', cId, 'invitations', iId), {
        sentAt: clampStr(newSentAt, 64),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const lookupInvitationByTokenCloud = async (
    clientId: string,
    token: string
  ): Promise<SurveyInvitation | null> => {
    const user = auth.currentUser;
    if (!user || !user.emailVerified || !user.email) return null;
    const cId = sanitizeFirestoreId(clientId);
    const path = `clients/${cId}/invitations`;

    try {
      const q = query(
        collection(db, path),
        where('employeeEmail', '==', normalizeEmail(user.email)),
        limit(10)
      );
      const snap = await getDocs(q);
      const match = snap.docs.find(
        (d) => (d.data().token || '').toUpperCase() === token.trim().toUpperCase()
      );
      if (!match) return null;
      const data = match.data();
      return {
        id: data.id || match.id,
        clientId: data.clientId || cId,
        companyName: data.companyName || '',
        employeeEmail: data.employeeEmail || '',
        employeeName: data.employeeName,
        department: data.department,
        token: data.token || '',
        status: data.status || 'pending',
        sentAt: data.sentAt || '',
        completedAt: data.completedAt,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  };

  const submitSurveyResponseAtomicCloud: FirebaseContextValue['submitSurveyResponseAtomicCloud'] =
    async (clientId, invitation, responseData) => {
      if (!auth.currentUser) return;
      const cId = sanitizeFirestoreId(clientId);
      const invId = sanitizeFirestoreId(invitation.id);
      const respId = sanitizeFirestoreId(`EMP-SUBMIT-${Date.now().toString().slice(-6)}`);
      const nowFull = new Date().toISOString().replace('T', ' ').slice(0, 16);
      const today = nowFull.split(' ')[0];

      const batch = writeBatch(db);
      const invRef = doc(db, 'clients', cId, 'invitations', invId);
      const respRef = doc(db, 'clients', cId, 'responses', respId);

      batch.update(invRef, {
        status: 'completed',
        completedAt: nowFull,
        updatedAt: serverTimestamp(),
      });

      batch.set(respRef, {
        id: respId,
        clientId: cId,
        invitationId: invId,
        department: clampStr(responseData.department, BLUEPRINT_LIMITS.nameMaxLength),
        seniority: responseData.seniority,
        gender: responseData.gender || 'Prefiero no decir',
        roleCategory: responseData.roleCategory,
        answers: responseData.answers,
        submittedAt: today,
        createdAt: serverTimestamp(),
      });

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `clients/${cId}/responses/${respId}`);
      }
    };

  const fetchResponsesCloud = async (clientId: string): Promise<EmployeeResponse[]> => {
    if (!auth.currentUser) return [];
    const cId = sanitizeFirestoreId(clientId);
    const path = `clients/${cId}/responses`;
    try {
      const q = query(collection(db, path), limit(250));
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          department: data.department || 'General',
          seniority: data.seniority || '1-3 años',
          gender: data.gender || 'Prefiero no decir',
          roleCategory: data.roleCategory || 'Administrativo',
          answers: data.answers || {},
          submittedAt: data.submittedAt || '',
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  };

  const fetchActionPlansCloud = async (clientId: string): Promise<ActionPlanItem[]> => {
    if (!auth.currentUser) return [];
    const cId = sanitizeFirestoreId(clientId);
    const path = `clients/${cId}/actionPlans`;
    try {
      const q = query(collection(db, path), limit(100));
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          dimension: data.dimension || '',
          itemId: data.itemId,
          priority: data.priority || 'Media',
          activity: data.activity || '',
          objective: data.objective || '',
          responsible: data.responsible || '',
          startDate: data.startDate || '2026-11-01',
          endDate: data.endDate || '2026-12-15',
          progress: typeof data.progress === 'number' ? data.progress : 0,
          phase: data.phase || 'Inicio / Preparación',
          kpi: data.kpi || '',
          resources: data.resources || '',
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  };

  const saveActionPlanCloud = async (
    clientId: string,
    item: ActionPlanItem,
    isNew: boolean
  ) => {
    if (!auth.currentUser) return;
    const cId = sanitizeFirestoreId(clientId);
    const planId = sanitizeFirestoreId(item.id);
    const path = `clients/${cId}/actionPlans/${planId}`;
    const docRef = doc(db, 'clients', cId, 'actionPlans', planId);

    const payload: Record<string, any> = {
      dimension: clampStr(item.dimension, BLUEPRINT_LIMITS.nameMaxLength),
      ...(typeof item.itemId === 'number' && !Number.isNaN(item.itemId)
        ? { itemId: Math.max(1, Math.min(200, Math.round(item.itemId))) }
        : {}),
      priority: item.priority,
      activity: clampStr(item.activity, BLUEPRINT_LIMITS.activityMaxLength),
      objective: clampStr(item.objective, BLUEPRINT_LIMITS.objectiveMaxLength),
      responsible: clampStr(item.responsible, BLUEPRINT_LIMITS.responsibleMaxLength),
      startDate: item.startDate,
      endDate: item.endDate,
      progress: Math.max(0, Math.min(100, Math.round(item.progress))),
      phase: item.phase,
      kpi: clampStr(item.kpi || '', BLUEPRINT_LIMITS.kpiMaxLength),
      resources: clampStr(item.resources || '', BLUEPRINT_LIMITS.resourcesMaxLength),
      updatedAt: serverTimestamp(),
    };

    try {
      if (isNew) {
        await setDoc(docRef, {
          ...payload,
          id: planId,
          clientId: cId,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(docRef, payload);
      }
    } catch (err) {
      handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
    }
  };

  const deleteActionPlanCloud = async (clientId: string, planId: string) => {
    if (!auth.currentUser) return;
    const cId = sanitizeFirestoreId(clientId);
    const pId = sanitizeFirestoreId(planId);
    const path = `clients/${cId}/actionPlans/${pId}`;
    try {
      await deleteDoc(doc(db, 'clients', cId, 'actionPlans', pId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  return (
    <FirebaseContext.Provider
      value={{
        authReady,
        firebaseUser,
        isMasterAdmin,
        isGoogleSigningIn,
        cloudClients,
        cloudLoaded,
        cloudError,
        signInWithGoogle,
        signOutFirebase,
        refreshClientsFromCloud,
        seedInitialDemoToCloud,
        createClientCloud,
        updateClientStatusCloud,
        renewClientAccessCloud,
        deleteClientCloud,
        updateClientInstrumentCloud,
        updateClientProfileCloud,
        fetchInvitationsCloud,
        createInvitationsCloud,
        resendInvitationCloud,
        lookupInvitationByTokenCloud,
        submitSurveyResponseAtomicCloud,
        fetchResponsesCloud,
        fetchActionPlansCloud,
        saveActionPlanCloud,
        deleteActionPlanCloud,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
