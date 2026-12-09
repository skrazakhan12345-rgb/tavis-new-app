import { initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth, GoogleAuthProvider } from "firebase/auth";
import {
  getFirestore,
  doc,
  getDocFromServer,
  type Firestore,
} from "firebase/firestore";
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  uploadString,
  getDownloadURL,
  type FirebaseStorage,
} from "firebase/storage";

interface FirebaseAppletConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  firestoreDatabaseId?: string;
}

const configModules = import.meta.glob("../firebase-applet-config.json", {
  eager: true,
}) as Record<string, { default?: FirebaseAppletConfig }>;

const fileConfig = Object.values(configModules)[0]?.default ?? null;

function readEnvStr(val: unknown): string {
  return typeof val === "string" ? val.trim() : "";
}

const envApiKey = readEnvStr(import.meta.env.VITE_FIREBASE_API_KEY);
const envProjectId = readEnvStr(import.meta.env.VITE_FIREBASE_PROJECT_ID);
const envConfig: FirebaseAppletConfig | null =
  envApiKey && envProjectId
    ? {
        apiKey: envApiKey,
        authDomain:
          readEnvStr(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) ||
          `${envProjectId}.firebaseapp.com`,
        projectId: envProjectId,
        storageBucket:
          readEnvStr(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) ||
          `${envProjectId}.firebasestorage.app`,
        messagingSenderId: readEnvStr(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID) || undefined,
        appId: readEnvStr(import.meta.env.VITE_FIREBASE_APP_ID) || undefined,
        firestoreDatabaseId: readEnvStr(import.meta.env.VITE_FIREBASE_DATABASE_ID) || undefined,
      }
    : null;

const loadedConfig = envConfig || fileConfig;

function isRealConfigValue(val?: string): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  const placeholders = ["pending-firebase-setup", "my_firebase", "your_", "placeholder"];
  return !placeholders.some((p) => trimmed.toLowerCase().includes(p));
}

export const isFirebaseConfigured = Boolean(
  isRealConfigValue(loadedConfig?.apiKey) && isRealConfigValue(loadedConfig?.projectId)
);

let appInstance: FirebaseApp;
let dbInstance: Firestore;
let authInstance: Auth;
let storageInstance: FirebaseStorage | null = null;

if (loadedConfig && isFirebaseConfigured) {
  appInstance = initializeApp(loadedConfig);
  dbInstance = loadedConfig.firestoreDatabaseId
    ? getFirestore(appInstance, loadedConfig.firestoreDatabaseId)
    : getFirestore(appInstance);
  authInstance = getAuth(appInstance);
  try {
    storageInstance = getStorage(appInstance);
  } catch {
    storageInstance = null;
  }
} else {
  // Fallback shell so UI boots cleanly for public visitors without Firebase keys
  appInstance = initializeApp({
    apiKey: "pending-firebase-setup",
    authDomain: "pending.firebaseapp.com",
    projectId: "pending-firebase-setup",
  });
  dbInstance = getFirestore(appInstance);
  authInstance = getAuth(appInstance);
}

export const db = dbInstance;
export const auth = authInstance;
export const storage = storageInstance;
export const googleProvider = new GoogleAuthProvider();
export const FOUNDER_OWNER_EMAIL = "skrazakhan12345@gmail.com";

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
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
  console.error("Firestore Error:", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  if (!isFirebaseConfigured) return;
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.warn("Firestore offline; running with resilient local fallback.");
    }
  }
}

export async function uploadMediaToFirebaseStorage(
  path: string,
  payload: Blob | string
): Promise<string | null> {
  if (!isFirebaseConfigured || !storageInstance || !auth.currentUser) {
    return null;
  }
  try {
    const fileRef = storageRef(storageInstance, path);
    if (typeof payload === "string") {
      if (!payload.startsWith("data:")) return payload;
      await uploadString(fileRef, payload, "data_url");
    } else {
      await uploadBytes(fileRef, payload);
    }
    return await getDownloadURL(fileRef);
  } catch {
    return null;
  }
}
