import { auth } from "./firebase/client";

const backendUrl = import.meta.env.VITE_BACKEND_URL || (import.meta.env.DEV ? "http://localhost:3001" : "");

export async function requestMaintenanceAnalysis(payload) {
  if (!backendUrl) throw new Error("Backend URL is not configured for this production build.");
  const token = auth?.currentUser ? await auth.currentUser.getIdToken() : null;
  const response = await fetch(`${backendUrl}/api/maintenance/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(payload)
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Backend request failed (${response.status})`);
  return body;
}
