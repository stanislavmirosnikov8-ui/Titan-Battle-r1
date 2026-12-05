# Firestore Security Specification — Titan Arena

## 1. Relationship Mapping & Source of Truth
- **`/users/{userId}` (`PlayerProfile`)**: Root player save document. Each document is strictly owned by the verified Firebase Auth user whose UID equals both `{userId}` and `data.ownerId`. Zero PII (no email, phone, or address) is stored inside the document.
- **`/restoredSnapshots/{recordKey}` (`RestoredSnapshot`)**: Admin-only recovery backups documenting pre-reset coins and units (`guest_vlpr59zipjz`, `@zloi_pepsi`, `@titanspeakermanglather`, `@gamework4352`). Only the bootstrapped verified admin (`banperikbanper@gmail.com`) or UIDs present in `/admins/{uid}` may read or write these documents.
- **`/admins/{adminUid}` (`AdminEntry`)**: Trusted RBAC role registry. Only the bootstrapped verified admin (`banperikbanper@gmail.com` with `email_verified == true`) may create/delete admin records; listed admins may `get` only their own entry.

## 2. Data Invariants
1. **Default-Deny Catch-All**: Every unmatched path (including `/test/connection`) is denied for read and write.
2. **Verified Identity**: Every write requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Path Variable Hardening**: Every single-document `get`, `create`, `update`, and `delete` enforces `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, length 1..128 or 1..64).
4. **Strict Keys & Anti-Update-Gap**: Standalone `isValidPlayerProfile`, `isValidRestoredSnapshot`, and `isValidAdminEntry` validate exact required/allowed key sets (`hasAll` + `hasOnly`), types, bounds, character allowlist (`.hasOnly([...])`), array size limits, and string lengths on **both** `create` and `update`.
5. **Action-Based Updates**: Every `allow update` wraps the entity validator and checks `incoming().diff(existing()).affectedKeys().hasOnly([...])` explicitly.
6. **Immutable Fields**: `ownerId`, `createdAt`, `schemaVersion` (on `users`), and `recordKey`, `grantId`, `createdBy`, `createdAt` (on `restoredSnapshots`) can never be mutated after creation.
7. **Server Timestamps**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
8. **No Open List Queries**: `users` list is limited to `resource.data.ownerId == request.auth.uid || isAdmin()`. `restoredSnapshots` and `admins` list are strictly `isAdmin()`.
9. **Monotonic Progress Safety**: `tvmanDamage`, `titanDamage`, and `playtimeSeconds` cannot decrease on normal player updates (`incoming().field >= existing().field`), preventing stale tabs from silently rolling back cumulative stats.

## 3. The "Dirty Dozen" Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Read** — `GET /users/uid_alice` with `auth = null`.
2. **Unverified Email Write** — `CREATE /users/uid_alice` with `email_verified = false`.
3. **Cross-User Read (PII/Profile Leak)** — `GET /users/uid_bob` signed in as `uid_alice`.
4. **Identity Spoofing on Create** — `CREATE /users/uid_alice` with `{ ownerId: "uid_bob", ... }`.
5. **Owner Hijack on Update** — `UPDATE /users/uid_alice` changing `ownerId` to `"uid_eve"`.
6. **Shadow / Ghost Field Injection** — `CREATE` or `UPDATE /users/uid_alice` adding `isAdmin: true` or `role: "admin"`.
7. **ID Poisoning / Path Traversal** — `CREATE /users/` + 200-char junk string or `bad$id`.
8. **Backdated / Forged Client Timestamp** — `UPDATE /users/uid_alice` setting `updatedAt` to a fixed past timestamp instead of `serverTimestamp()`.
9. **Immutable `createdAt` Tampering** — `UPDATE /users/uid_alice` modifying `createdAt`.
10. **Invalid Character Allowlist / Value Poisoning** — `UPDATE /users/uid_alice` with `unlockedChars: ["videotaper", "brute", "hacked_god_mode"]` or `coins: -50` or `coins: 999999999999`.
11. **Unbounded Array / String DoW (Denial of Wallet)** — `UPDATE /users/uid_alice` with `claimedGrantIds` of length 150 or `customNickname` of length 500.
12. **Admin Email Spoofing & Self-Escalation** — `CREATE /admins/uid_eve` as non-admin, or `GET /restoredSnapshots/guest_vlpr59zipjz` with `email: "banperikbanper@gmail.com"` and `email_verified: false`.
