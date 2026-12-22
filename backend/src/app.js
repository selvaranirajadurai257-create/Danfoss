import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import healthRoutes from "./routes/health.routes.js";
import maintenanceRoutes from "./routes/maintenance.routes.js";
import { errorHandler } from "./middleware/errorHandler.js";

export const app = express();
app.use(helmet());
const corsOptions = {
  origin: (requestOrigin, callback) => {
    // Non-browser requests have no Origin header and remain usable for health checks.
    callback(null, !requestOrigin || env.frontendOrigins.includes(requestOrigin));
  },
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204
};
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));
app.use(express.json({ limit: "100kb" }));
app.get("/", (_request, response) => response.json({ service: "Danfoss Drive Monitoring API", status: "ok" }));
app.use("/health", healthRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use((_request, response) => response.status(404).json({ error: "Not found." }));
app.use(errorHandler);
