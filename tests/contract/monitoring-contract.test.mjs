import assert from "node:assert/strict";
import fs from "node:fs";

const paths = JSON.parse(fs.readFileSync("shared/firebase-paths.json", "utf8"));
const schema = JSON.parse(fs.readFileSync("shared/monitoring-schema.json", "utf8"));

assert.equal(paths.latest, "drivers/fc302_01/latest");
assert.equal(paths.history, "drivers/fc302_01/history");
assert.equal(paths.faults, "drivers/fc302_01/faults");
assert.deepEqual(schema.required, [
  "device_id",
  "timestamp_ms",
  "acquisition_start_ms",
  "acquisition_duration_ms",
  "drive",
  "temperature",
  "vibration",
  "quality"
]);

// Contract fixture only: this deliberately omits speed_rpm and sensor values
// to verify that optional/missing values are not made mandatory by the UI.
const fixture = {
  device_id: "fc302_01",
  timestamp_ms: 1700000000000,
  acquisition_start_ms: 1700000000000,
  acquisition_duration_ms: 200,
  drive: { frequency_hz: 50 },
  temperature: {},
  vibration: {},
  quality: { drive_ok: true }
};
for (const key of schema.required) assert.ok(Object.hasOwn(fixture, key), `missing required key: ${key}`);
assert.equal(Object.hasOwn(fixture.drive, "speed_rpm"), false);
console.log("Monitoring contract checks passed.");
