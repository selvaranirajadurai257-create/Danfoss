import "dotenv/config";

const nodeEnv = process.env.NODE_ENV || "development";

const numberFromEnv = (key, fallback) => {
  const value = Number(process.env[key]);
  return Number.isFinite(value) ? value : fallback;
};

export const env = Object.freeze({
  nodeEnv,
  port: numberFromEnv("PORT", 3001),
  frontendOrigin: process.env.FRONTEND_ORIGIN || (nodeEnv === "production" ? "" : "http://localhost:5173"),
  firebaseDatabaseUrl: process.env.FIREBASE_DATABASE_URL || "",
  groqApiKey: process.env.GROQ_API_KEY || "",
  groqModel: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
  aiTimeoutMs: numberFromEnv("AI_REQUEST_TIMEOUT_MS", 30000),
  aiRateLimitPerMinute: numberFromEnv("AI_RATE_LIMIT_PER_MINUTE", 20),
  logLevel: process.env.LOG_LEVEL || "info"
});
