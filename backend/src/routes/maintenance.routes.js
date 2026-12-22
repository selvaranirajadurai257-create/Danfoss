import { Router } from "express";
import { analyzeMaintenanceController } from "../controllers/maintenanceController.js";
import { requireFirebaseUser } from "../middleware/auth.js";
import { createRateLimit } from "../middleware/rateLimit.js";
import { env } from "../config/env.js";

const router = Router();
router.post(
  "/analyze",
  requireFirebaseUser,
  createRateLimit({ windowMs: 60000, max: env.aiRateLimitPerMinute }),
  analyzeMaintenanceController
);
export default router;
