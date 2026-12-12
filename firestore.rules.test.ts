/**
 * Security Rules Verification Suite (Phase 0 TDD Specification)
 * Verifies all "Dirty Dozen" adversarial payloads against firestore.rules
 * using @firebase/rules-unit-testing when running against the Firestore Emulator.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    name: '1. Unauthenticated Read on /clients/CLI-01',
    auth: null,
    operation: 'get',
    path: 'clients/CLI-01',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified Email Spoofing as Master Admin',
    auth: { uid: 'attacker-1', email: 'optimuntalent@gmail.com', email_verified: false },
    operation: 'create',
    path: 'clients/CLI-99',
    payload: { id: 'CLI-99', companyName: 'Fake', status: 'active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Self-Assigned master_admin Role on /users/{uid}',
    auth: { uid: 'user-1', email: 'user1@corp.com', email_verified: true },
    operation: 'create',
    path: 'users/user-1',
    payload: { uid: 'user-1', displayName: 'User', role: 'master_admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Role Escalation Update on /users/{uid}',
    auth: { uid: 'user-1', email: 'user1@corp.com', email_verified: true },
    operation: 'update',
    path: 'users/user-1',
    payload: { role: 'master_admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Shadow Ghost Field Injection on Client Update',
    auth: { uid: 'client-1', email: 'rh@innovatech.com', email_verified: true },
    operation: 'update',
    path: 'clients/CLI-01',
    payload: { isSuperUser: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Path ID Poisoning with Invalid Characters',
    auth: { uid: 'admin-1', email: 'optimuntalent@gmail.com', email_verified: true },
    operation: 'create',
    path: 'clients/bad$id!with*spaces',
    payload: { id: 'bad$id!with*spaces' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. PII Cross-Tenant Read on /users/{otherUid}/private/info',
    auth: { uid: 'user-1', email: 'user1@corp.com', email_verified: true },
    operation: 'get',
    path: 'users/user-2/private/info',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Unscoped Blanket List Query on /clients',
    auth: { uid: 'user-1', email: 'user1@corp.com', email_verified: true },
    operation: 'list',
    path: 'clients',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Suspended Client Creating Action Plan',
    auth: { uid: 'client-3', email: 'rrhh@logisticaglobal.com', email_verified: true },
    operation: 'create',
    path: 'clients/CLI-03/actionPlans/ACT-99',
    payload: { id: 'ACT-99', clientId: 'CLI-03', activity: 'Test' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Client Extending Own Expiration Date or Customizing Items',
    auth: { uid: 'client-1', email: 'rh@innovatech.com', email_verified: true },
    operation: 'update',
    path: 'clients/CLI-01',
    payload: { expirationDate: '2099-12-31', disabledItemIds: [1, 2] },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Re-using Completed Survey Invitation Token',
    auth: { uid: 'emp-1', email: 'j.perez@innovatech.com', email_verified: true },
    operation: 'update',
    path: 'clients/CLI-01/invitations/INV-101',
    payload: { status: 'completed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Client-Spoofed Timestamp & Overlong String Poisoning',
    auth: { uid: 'admin-1', email: 'optimuntalent@gmail.com', email_verified: true },
    operation: 'create',
    path: 'clients/CLI-88',
    payload: { id: 'CLI-88', companyName: 'A'.repeat(500), createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
];
