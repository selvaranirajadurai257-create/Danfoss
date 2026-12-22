import assert from "node:assert/strict";
import { app } from "../../backend/src/app.js";

const server = app.listen(0);
try {
  await new Promise((resolve) => server.once("listening", resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const health = await fetch(`${baseUrl}/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).status, "ok");

  const cors = await fetch(`${baseUrl}/health`, { headers: { Origin: "http://localhost:5173" } });
  assert.equal(cors.headers.get("access-control-allow-origin"), "http://localhost:5173");

  const unauthenticated = await fetch(`${baseUrl}/api/maintenance/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ latest: {} })
  });
  assert.ok([401, 503].includes(unauthenticated.status));
  assert.notEqual(unauthenticated.status, 200);

  const missingRoute = await fetch(`${baseUrl}/not-a-route`);
  assert.equal(missingRoute.status, 404);
  console.log("Backend integration checks passed.");
} finally {
  await new Promise((resolve) => server.close(resolve));
}
