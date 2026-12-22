import assert from "node:assert/strict";
import { app } from "../../backend/src/app.js";
import { buildMaintenanceContext, maintenanceContextLimits } from "../../backend/src/services/maintenanceContext.js";

const rawHistory = Array.from({ length: 60 }, (_, index) => ({
  timestamp_ms: index + 1,
  drive: { frequency_hz: 50, voltage_v: 400, current_a: 12, power_kw: 8, torque_nm: 20, speed_rpm: 1470, status_word: 0, operating_hours: 100, running_hours: 90, energy_kwh: 1000 },
  temperature: { ambient_c: 25, motor_surface_c: 50, temperature_rise_c: 25 },
  vibration: { x_g: 0.1, y_g: 0.1, z_g: 0.1, total_rms_g: 0.08, peak_g: 0.18, sample_count: 100 },
  quality: { drive_ok: true, temperature_ok: true, vibration_ok: true, speed_scale_verified: true, drive_errors: {}, sensor_errors: {} },
  simulation: { simulated: false, label: "repeated raw context that should not be forwarded" }
}));
const boundedContext = buildMaintenanceContext({ question: "Summarise history", data_source: "hardware", latest: rawHistory.at(-1), history: rawHistory, faults: [] });
assert.equal(boundedContext.history.length, maintenanceContextLimits.history);
assert.equal(boundedContext.history_summary.count, 45);
assert.equal(boundedContext.history[0].drive.operating_hours, 100);
assert.equal(boundedContext.history[0].vibration.sample_count, undefined);
assert.ok(JSON.stringify(boundedContext).length < JSON.stringify({ history: rawHistory }).length, "Groq context must be smaller than raw history");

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
  assert.match(JSON.stringify(boundedContext), /history_summary/);
  console.log("Backend integration checks passed.");
} finally {
  await new Promise((resolve) => server.close(resolve));
}
