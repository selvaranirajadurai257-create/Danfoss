import assert from "node:assert/strict";
import { app } from "../../backend/src/app.js";
import { buildMaintenanceContext, maintenanceContextLimits } from "../../backend/src/services/maintenanceContext.js";
import { HARDWARE_FIREBASE_PATHS, buildHardwareMaintenanceContext } from "../../backend/src/services/firebaseMaintenanceData.js";
import { isGroqTokenLimitError, resolveMaintenanceContext } from "../../backend/src/services/groqService.js";

function createMockDatabase(nodes, shouldFail = false) {
  let reads = 0;
  return {
    get reads() { return reads; },
    ref(path) {
      return {
        once: async () => {
          reads += 1;
          if (shouldFail) throw new Error("mock Firebase connection failure");
          return { val: () => nodes[path] };
        }
      };
    }
  };
}

const firebaseLatest = {
  timestamp_ms: 1700000000000,
  drive: { current_a: 4.8, frequency_hz: 50 },
  temperature: { motor_surface_c: 42 }
};
const firebaseHistory = Object.fromEntries(Array.from({ length: 20 }, (_, index) => [
  `reading-${index}`,
  { timestamp_ms: 1699990000000 + index * 60000, drive: { current_a: 4.8 + index / 100 }, temperature: { motor_surface_c: 42 + index / 10 } }
]));
const firebaseFaults = Object.fromEntries(Array.from({ length: 15 }, (_, index) => [
  `fault-${index}`,
  { timestamp_ms: 1699990000000 + index * 60000, state: index % 2 ? "CLEARED" : "WARNING", alarm_word: index }
]));
const mockDatabase = createMockDatabase({
  [HARDWARE_FIREBASE_PATHS.latest]: firebaseLatest,
  [HARDWARE_FIREBASE_PATHS.history]: firebaseHistory,
  [HARDWARE_FIREBASE_PATHS.faults]: firebaseFaults
});

const hardwareResolution = await resolveMaintenanceContext({
  question: "What is the latest motor current and temperature?",
  data_source: "hardware",
  latest: { timestamp_ms: 1700000000000, drive: { current_a: 9.5 }, temperature: { motor_surface_c: 65 } },
  history: [],
  faults: []
}, { database: mockDatabase });
assert.equal(hardwareResolution.context.latest.drive.current_a, 4.8);
assert.equal(hardwareResolution.context.latest.temperature.motor_surface_c, 42);
assert.equal(hardwareResolution.context.data_source_label, "FIREBASE HARDWARE DATA");
assert.doesNotMatch(JSON.stringify(hardwareResolution.context), /9\.5|65/);
assert.equal(hardwareResolution.metadata.data_source, "FIREBASE HARDWARE DATA");
assert.equal(hardwareResolution.metadata.history_records, 20);
assert.equal(hardwareResolution.metadata.fault_records, 15);
assert.equal(mockDatabase.reads, 3);
assert.equal(hardwareResolution.context.history.length, 15);
assert.equal(hardwareResolution.context.faults.length, 12);
assert.equal(hardwareResolution.context.history_summary.count, 5);

const simulatedResolution = await resolveMaintenanceContext({
  question: "What is the latest motor current and temperature?",
  data_source: "simulated",
  latest: { timestamp_ms: 1700000000000, drive: { current_a: 9.5 }, temperature: { motor_surface_c: 65 }, simulation: { simulated: true } },
  history: [],
  faults: []
}, { database: { ref: () => { throw new Error("simulation must not read Firebase"); } } });
assert.equal(simulatedResolution.context.latest.drive.current_a, 9.5);
assert.equal(simulatedResolution.context.latest.temperature.motor_surface_c, 65);
assert.equal(simulatedResolution.context.data_source_label, "SIMULATED DATA");
assert.equal(simulatedResolution.metadata.data_source, "SIMULATED DATA");

await assert.rejects(
  () => buildHardwareMaintenanceContext({ question: "test" }, createMockDatabase({
    [HARDWARE_FIREBASE_PATHS.latest]: null,
    [HARDWARE_FIREBASE_PATHS.history]: null,
    [HARDWARE_FIREBASE_PATHS.faults]: null
  })),
  (error) => error.code === "FIREBASE_NO_HARDWARE_DATA" && error.status === 404
);
assert.equal(isGroqTokenLimitError({ status: 413 }), true);
assert.equal(isGroqTokenLimitError(new Error("TPM token limit exceeded")), true);
assert.equal(isGroqTokenLimitError(new Error("temporary upstream failure")), false);
await assert.rejects(
  () => buildHardwareMaintenanceContext({ question: "test" }, createMockDatabase({}, true)),
  (error) => error.code === "FIREBASE_DATA_UNAVAILABLE" && error.status === 503
);
await assert.rejects(
  () => buildHardwareMaintenanceContext({ question: "test" }, createMockDatabase({
    [HARDWARE_FIREBASE_PATHS.latest]: { timestamp_ms: "invalid", drive: { current_a: 4.8 } },
    [HARDWARE_FIREBASE_PATHS.history]: { invalid: { timestamp_ms: "invalid" } },
    [HARDWARE_FIREBASE_PATHS.faults]: {}
  })),
  (error) => error.code === "FIREBASE_NO_HARDWARE_DATA" && error.status === 404
);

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

  const productionCors = await fetch(`${baseUrl}/health`, { headers: { Origin: "https://danfossdrives.web.app" } });
  assert.equal(productionCors.headers.get("access-control-allow-origin"), "https://danfossdrives.web.app");

  const preflight = await fetch(`${baseUrl}/api/maintenance/analyze`, {
    method: "OPTIONS",
    headers: {
      Origin: "https://danfossdrives.web.app",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "authorization,content-type"
    }
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), "https://danfossdrives.web.app");
  assert.match(preflight.headers.get("access-control-allow-headers") || "", /Authorization/i);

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
