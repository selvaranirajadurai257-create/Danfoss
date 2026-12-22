import { Router } from "express";
import { env } from "../config/env.js";
import { firebaseAdminConfigured } from "../services/firebaseAdmin.js";

const router = Router();
router.get("/", (_request, response) => response.json({
  status: "ok",
  service: "danfoss-drive-monitoring-backend",
  environment: env.nodeEnv,
  firebaseAdminConfigured,
  groqConfigured: Boolean(env.groqApiKey),
  timestamp_ms: Date.now()
}));
export default router;
