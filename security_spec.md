# Security Specification — Workplace Climate Assessment by Optimun Talent

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied (`allow read, write: if false`).
2. **Verified Identity**: All reads/writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **Zero-Trust RBAC**: Master Admin privileges are strictly derived from `/admins/$(request.auth.uid)` or verified runtime admin email `optimuntalent@gmail.com`. Client users cannot self-escalate `role` to `master_admin`.
4. **Master Gate & Active Parent Check**: Subcollections (`/clients/{clientId}/invitations`, `/clients/{clientId}/responses`, `/clients/{clientId}/actionPlans`) verify parent `/clients/{clientId}` existence, ownership, and `'active'` license status via `get()`.
5. **Strict Schema & No Shadow Fields**: Every `create` checks `keys().hasAll(...)` and `keys().hasOnly(...)`; every `update` starts with `isValid[Entity](incoming())` and uses `diff(existing()).affectedKeys().hasOnly(...)`.
6. **PII Isolation**: User email is isolated in `/users/{userId}/private/info`; no collection allows blanket `isSignedIn()` reads or unscoped `list` queries.
7. **Terminal State Locking**: Once a `SurveyInvitation` reaches `status == 'completed'`, non-admin updates are permanently rejected.
8. **Atomic Submission**: Collaborator `EmployeeResponse` creation requires `getAfter()` verification that the referenced `SurveyInvitation` transitions atomically from `'pending'` to `'completed'` in the same batch.
9. **Temporal & Immutable Integrity**: `createdAt == request.time` on create; `createdAt == existing().createdAt` and `updatedAt == request.time` on update.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Read/Write**: Reading `/clients/CLI-01` or writing `/clients/CLI-01/responses/R1` with `auth == null`.
2. **Unverified Email Spoofing**: Calling with `email: "optimuntalent@gmail.com"` and `email_verified: false`.
3. **Self-Assigned Admin Escalation**: Creating `/users/{uid}` with `role: "master_admin"` as a non-admin user.
4. **Profile Role Mutation**: Updating `/users/{uid}` `role` from `"client"` to `"master_admin"`.
5. **Shadow / Ghost Field Injection**: Creating or updating `/clients/CLI-01` with extra field `isSuperUser: true`.
6. **Path ID Poisoning**: Creating `/clients/invalid$id%20overlong...` failing `^[a-zA-Z0-9_\-]+$` or `> 128` chars.
7. **PII Cross-Tenant Read**: Client A attempting `get()` on `/users/{clientB_uid}/private/info` or `/clients/CLI-02`.
8. **Blanket List Query**: Client A issuing unscoped `list` on `/clients` without matching `ownerUid` or `email`.
9. **Suspended Client Write**: A suspended client (`status == 'suspended'`) attempting to create an invitation or action plan.
10. **Client Modifying License / Survey Items**: Client owner attempting to update `expirationDate`, `status`, `disabledItemIds`, or `customItems` on `/clients/{clientId}`.
11. **Double Survey Submission (Terminal State Bypass)**: Collaborator attempting to update an already `'completed'` invitation or create a second response referencing a `'completed'` invitation.
12. **Client-Spoofed Timestamp / Payload Poisoning**: Submitting `createdAt` in the past or injecting a 1MB string into `companyName`/`activity`.
