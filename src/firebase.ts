import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const MASTER_ADMIN_EMAIL = 'optimuntalent@gmail.com';

// Startup Firestore connection check (per error-handling-and-sdk.md)
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validation helpers synchronized verbatim with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
export const BLUEPRINT_LIMITS = {
  idMaxLength: 128,
  companyNameMaxLength: 200,
  nameMaxLength: 120,
  emailMaxLength: 254,
  notesMaxLength: 1000,
  deactivationReasonMaxLength: 500,
  avatarUrlMaxLength: 150000,
  tokenMaxLength: 64,
  activityMaxLength: 300,
  objectiveMaxLength: 500,
  responsibleMaxLength: 160,
  kpiMaxLength: 300,
  resourcesMaxLength: 300,
  disabledItemsMaxCount: 100,
  customItemsMaxCount: 50,
} as const;

export function clampStr(value: string | undefined | null, maxLength: number): string {
  const trimmed = (value ?? '').trim();
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

export function normalizeEmail(email: string): string {
  return clampStr(email.toLowerCase(), BLUEPRINT_LIMITS.emailMaxLength);
}

export function sanitizeFirestoreId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, BLUEPRINT_LIMITS.idMaxLength);
  return cleaned || `id-${Date.now()}`;
}
