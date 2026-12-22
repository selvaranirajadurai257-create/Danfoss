import { getApps, initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getDatabase } from "firebase-admin/database";
import { env } from "../config/env.js";

let adminApp = null;
let initError = null;

if (env.firebaseDatabaseUrl) {
  try {
    adminApp = getApps()[0] || initializeApp({
      credential: applicationDefault(),
      databaseURL: env.firebaseDatabaseUrl
    });
  } catch (error) {
    initError = error;
  }
}

export const firebaseAdminConfigured = Boolean(adminApp);
export const firebaseAdminError = initError;

export function getAdminAuth() {
  if (!adminApp) throw new Error("Firebase Admin is not configured.");
  return getAuth(adminApp);
}

export function getAdminDatabase() {
  if (!adminApp) throw new Error("Firebase Admin is not configured.");
  return getDatabase(adminApp);
}
