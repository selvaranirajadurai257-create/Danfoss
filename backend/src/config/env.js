import "dotenv/config";

const nodeEnv = process.env.NODE_ENV || "development";

const numberFromEnv = (key, fallback) => {
  const value = Number(process.env[key]);
  return Number.isFinite(value) ? value : fallback;
};

const splitOrigins = (value) => String(value || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const configuredFrontendOrigins = [
  ...splitOrigins(process.env.FRONTEND_ORIGIN),
  ...splitOrigins(process.env.FRONTEND_ORIGINS)
];

const frontendOrigins = [...new Set([
  ...configuredFrontendOrigins,
  ...(nodeEnv === "development" ? ["http://localhost:5173"] : []),
  "https://danfossdrives.web.app",
  "https://drivepro-4b150.web.app"
])];

export const env = Object.freeze({
  nodeEnv,
  port: numberFromEnv("PORT", 3001),
  frontendOrigin: frontendOrigins[0] || "",
  frontendOrigins: Object.freeze(frontendOrigins),
  firebaseDatabaseUrl: process.env.FIREBASE_DATABASE_URL || "",
  groqApiKey: process.env.GROQ_API_KEY || "",
  groqModel: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
  aiTimeoutMs: numberFromEnv("AI_REQUEST_TIMEOUT_MS", 30000),
  aiRateLimitPerMinute: numberFromEnv("AI_RATE_LIMIT_PER_MINUTE", 20),
  logLevel: process.env.LOG_LEVEL || "info"
});
