export function errorHandler(error, _request, response, _next) {
  console.error("Unhandled backend error:", error?.message || "Unknown error");
  if (response.headersSent) return;
  response.status(500).json({ error: "Internal server error." });
}
