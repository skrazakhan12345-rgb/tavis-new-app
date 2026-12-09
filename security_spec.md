# TAVIS Phase 3 Security Specification

## Data Invariants
1. User PII (`email`, `phone`, `biometricEnabled`, `twoFactorEnabled`) lives exclusively in `/users/{userId}/private/{docId}` and is readable/writable ONLY by `request.auth.uid == userId`.
2. Safe Escrow Wallets, Transactions, and Connected Payment Methods live in owner-scoped subcollections (`/users/{userId}/wallets`, `/transactions`, `/paymentMethods`) where `ownerId == request.auth.uid`.
3. Public user profile roles are restricted strictly to `['worker', 'reseller', 'shopkeeper', 'factory', 'buyer']` — privilege escalation (`admin`, `founder`) is blocked at the rule level.
4. `EscrowTransaction` records entering terminal state `'Released'` cannot be mutated by non-admin clients.
5. `FounderConfig` (1% commission payout routing & global broadcast) is writable ONLY by the verified Founder/Admin (`skrazakhan12345@gmail.com` with `email_verified == true` or explicit `admins/{uid}` document).

## Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/u1/wallets/main`
2. Cross-user read of `/users/u2/private/info` as `u1`
3. User registration with ghost field `isAdmin: true`
4. User registration with `role: "admin"`
5. User creating wallet with spoofed `ownerId: "victimUid"`
6. User setting negative `balanceUsd: -500`
7. User mutating `createdAt` during profile update
8. User releasing already-`Released` terminal transaction
9. Unverified user creating a listing with `verifiedByFounder: true`
10. Non-admin modifying `/founderConfig/payoutAccount`
11. Document ID exceeding 128 chars or containing invalid symbols (`../evil`)
12. Unconstrained `list` query across another user's `/transactions`
