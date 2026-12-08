# Security Specification — VORQIVA Booking System

## 1. Data Invariants
1. **PII Isolation**: Client PII (`name`, `phone`, `email`, `businessName`, `businessPhone`, `serviceAreas`, `notes`) exists ONLY in `/bookings/{bookingId}`, which is strictly restricted to verified admins (`isAdmin()`) for `get`, `list`, `update`, and `delete`.
2. **Slot Lock Atomicity**: Every `/bookings/{bookingId}` creation MUST atomically pair with `/bookedSlots/{slotKey}` (`existsAfter`), preventing orphaned bookings or silent double-bookings without exposing PII in `/bookedSlots`.
3. **Strict Keys & Types**: Both `create` and `update` enforce `hasAll` / `hasOnly` (or `affectedKeys().hasOnly(...)`) and strict `.size()` limits on all strings.
4. **Temporal & Lifecycle Integrity**: `createdAt` and `updatedAt` must equal `request.time`. New bookings must enter with `status == 'pending'`. Immutable fields (`bookingCode`, `slotKey`, `createdAt`) cannot be modified on update.
5. **Verified Admin Only**: Admin email checks always enforce `request.auth.token.email_verified == true`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Public PII Read**: Unauthenticated `get(/bookings/bk_1)` -> `PERMISSION_DENIED`.
2. **Public PII List**: Unauthenticated `list(/bookings)` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Signed-in user with `email: 'ylee9017@gmail.com'` and `email_verified: false` reading `/bookings` -> `PERMISSION_DENIED`.
4. **Ghost Field Injection on Booking Create**: `create(/bookings/bk_2, { ...valid, isVerified: true })` -> `PERMISSION_DENIED`.
5. **Orphan Booking Without Slot Lock**: `create(/bookings/bk_3, valid)` without matching `/bookedSlots/{slotKey}` in batch -> `PERMISSION_DENIED`.
6. **Pre-Confirmed Status Bypass**: `create(/bookings/bk_4, { ...valid, status: 'confirmed' })` -> `PERMISSION_DENIED`.
7. **Forged Client Timestamp**: `create(/bookings/bk_5, { ...valid, createdAt: customPastTimestamp })` -> `PERMISSION_DENIED`.
8. **Slot ID Poisoning**: `create(/bookedSlots/../../../../etc/passwd, validSlot)` -> `PERMISSION_DENIED`.
9. **Oversized Name Resource Exhaustion**: `create(/bookings/bk_6, { ...valid, name: 'a'.repeat(500) })` -> `PERMISSION_DENIED`.
10. **Non-Admin Slot Deletion**: Unauthenticated or non-admin `delete(/bookedSlots/2026-12-08_1030)` -> `PERMISSION_DENIED`.
11. **Non-Admin Status Update**: Non-admin `update(/bookings/bk_1, { status: 'cancelled' })` -> `PERMISSION_DENIED`.
12. **Self-Assigned Admin Escalation**: Non-admin `create(/admins/attackerUid, { role: 'admin' })` -> `PERMISSION_DENIED`.
