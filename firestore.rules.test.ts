// Security verification matrix for TAVIS Firestore Rules (Phase 0 TDD)
export const DIRTY_DOZEN_CASES = [
  { id: 1, path: "/users/u1/wallets/main", operation: "get", expected: "PERMISSION_DENIED", reason: "Unauthenticated access blocked by master gate" },
  { id: 2, path: "/users/u2/private/info", operation: "get", expected: "PERMISSION_DENIED", reason: "PII isolated to owner UID only" },
  { id: 3, path: "/users/u1", operation: "create", expected: "PERMISSION_DENIED", reason: "Ghost field isAdmin rejected by hasOnly()" },
  { id: 4, path: "/users/u1", operation: "create", expected: "PERMISSION_DENIED", reason: "Role outside allowlist rejected" },
  { id: 5, path: "/users/u1/wallets/main", operation: "create", expected: "PERMISSION_DENIED", reason: "ownerId != request.auth.uid rejected" },
  { id: 6, path: "/users/u1/wallets/main", operation: "update", expected: "PERMISSION_DENIED", reason: "Negative balanceUsd rejected" },
  { id: 7, path: "/users/u1", operation: "update", expected: "PERMISSION_DENIED", reason: "Immutable createdAt change rejected" },
  { id: 8, path: "/users/u1/transactions/tx1", operation: "update", expected: "PERMISSION_DENIED", reason: "Terminal Released state locked" },
  { id: 9, path: "/listings/l1", operation: "create", expected: "PERMISSION_DENIED", reason: "Client cannot set verifiedByFounder: true" },
  { id: 10, path: "/founderConfig/payout", operation: "write", expected: "PERMISSION_DENIED", reason: "Restricted to verified Founder Admin" },
  { id: 11, path: "/listings/invalid..id", operation: "create", expected: "PERMISSION_DENIED", reason: "isValidId() rejects invalid characters" },
  { id: 12, path: "/users/u2/transactions", operation: "list", expected: "PERMISSION_DENIED", reason: "List enforces ownerId == request.auth.uid" },
] as const;
