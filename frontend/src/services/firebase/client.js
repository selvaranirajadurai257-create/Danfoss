import { getApp, getApps, initializeApp } from "@firebase/app";
import { getAuth, browserLocalPersistence, setPersistence } from "@firebase/auth";
import { getDatabase } from "@firebase/database";

const requiredKeys = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_DATABASE_URL",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_STORAGE_BUCKET",
  "VITE_FIREBASE_MESSAGING_SENDER_ID",
  "VITE_FIREBASE_APP_ID"
];

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const missingKeys = requiredKeys.filter((key) => !import.meta.env[key]);
export const firebaseConfigured = missingKeys.length === 0;
export const firebaseConfigError = firebaseConfigured
  ? null
  : `Missing Firebase configuration: ${missingKeys.join(", ")}`;

let app;
let auth;
let database;

if (firebaseConfigured) {
  app = getApps().length ? getApp() : initializeApp(config);
  auth = getAuth(app);
  database = getDatabase(app);
  setPersistence(auth, browserLocalPersistence).catch(() => undefined);
}

export { app, auth, database };
