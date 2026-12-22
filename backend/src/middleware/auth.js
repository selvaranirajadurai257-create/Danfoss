import { getAdminAuth, firebaseAdminConfigured } from "../services/firebaseAdmin.js";

export async function requireFirebaseUser(request, response, next) {
  if (!firebaseAdminConfigured) {
    return response.status(503).json({ error: "Firebase Admin authentication is not configured." });
  }
  const header = request.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return response.status(401).json({ error: "Bearer authentication is required." });
  try {
    request.user = await getAdminAuth().verifyIdToken(token);
    return next();
  } catch {
    return response.status(401).json({ error: "Invalid or expired authentication token." });
  }
}
