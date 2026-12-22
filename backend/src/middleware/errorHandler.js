export function errorHandler(error, _request, response, _next) {
  console.error("Unhandled backend error:", error?.message || "Unknown error");
  if (response.headersSent) return;
  if (error?.code === "GROQ_TOKEN_LIMIT") return response.status(413).json({ error: error.message });
  if (error?.code === "FIREBASE_NO_HARDWARE_DATA" || error?.code === "FIREBASE_DATA_UNAVAILABLE" || error?.code === "FIREBASE_MIXED_DATA") {
    return response.status(error.status || 503).json({ error: error.message });
  }
  response.status(500).json({ error: "Internal server error." });
}
