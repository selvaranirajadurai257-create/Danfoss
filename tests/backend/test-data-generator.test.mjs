import assert from "node:assert/strict";
import { buildHardwareMaintenanceContext } from "../../backend/src/services/firebaseMaintenanceData.js";
import {
  TEST_DATA_COUNTS,
  TEST_DATA_SOURCE,
  TEST_FIREBASE_PATHS,
  buildTestDataset,
  cleanupTestData,
  inspectTestDataSafety,
  writeTestData
} from "../../backend/src/services/firebaseTestData.js";

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function createDatabase(initial = {}) {
  const nodes = clone(initial) || {};
  const pathValue = (path) => {
    const parts = path.split("/");
    let value = nodes[parts.shift()];
    for (const part of parts) value = value?.[part];
    return value;
  };
  const setPath = (path, value) => {
    const parts = path.split("/");
    const leaf = parts.pop();
    let parent = nodes;
    for (const part of parts) parent = parent[part] ||= {};
    parent[leaf] = clone(value);
  };
  const removePath = (path) => {
    const parts = path.split("/");
    const leaf = parts.pop();
    let parent = nodes;
    for (const part of parts) parent = parent?.[part];
    if (parent) delete parent[leaf];
  };
  for (const [path, value] of Object.entries(initial)) setPath(path, value);
  return {
    nodes,
    ref(path) {
      return {
        once: async () => ({ val: () => clone(pathValue(path)) }),
        set: async (value) => setPath(path, value),
        remove: async () => removePath(path)
      };
    }
  };
}

const testRunId = "mock-run-001";
const dataset = buildTestDataset({ testRunId, startTimestampMs: 1700000000000, intervalMs: 60000 });
assert.equal(Object.keys(dataset.history).length, TEST_DATA_COUNTS.history);
assert.equal(Object.keys(dataset.faults).length, TEST_DATA_COUNTS.faults);
assert.equal(dataset.latest.scenario, "overcurrent");
const timestamps = Object.values(dataset.history).map((record) => record.timestamp_ms);
assert.deepEqual(timestamps, [...timestamps].sort((a, b) => a - b));
for (const record of [...Object.values(dataset.history), ...Object.values(dataset.faults), dataset.latest]) {
  for (const field of ["data_source", "test_run_id", "timestamp", "timestamp_ms", "current_rms", "voltage", "temperature", "vibration", "frequency", "power_factor"]) {
    assert.notEqual(record[field], undefined, `missing required test field ${field}`);
  }
  assert.equal(record.data_source, TEST_DATA_SOURCE);
  assert.equal(record.test_run_id, testRunId);
  assert.ok(Number.isFinite(Date.parse(record.timestamp)));
}
assert.deepEqual(
  new Set(Object.values(dataset.history).map((record) => record.scenario)),
  new Set(["normal_operation", "increasing_temperature", "increasing_vibration", "overcurrent"])
);

const emptyDatabase = createDatabase();
assert.equal((await inspectTestDataSafety(emptyDatabase, testRunId)).safe, true);
const writeResult = await writeTestData(emptyDatabase, dataset);
assert.deepEqual(writeResult, { testRunId, latestRecords: 1, historyRecords: 40, faultRecords: 4 });
assert.equal(emptyDatabase.nodes["drivers"].fc302_01.history["test_mock-run-001_history_001"].data_source, TEST_DATA_SOURCE);
await writeTestData(emptyDatabase, dataset);
assert.equal(Object.keys(emptyDatabase.nodes.drivers.fc302_01.history).length, 40, "own rerun must be idempotent");
const hardwareContext = await buildHardwareMaintenanceContext({ question: "Analyse the temperature, vibration and overcurrent trend." }, emptyDatabase);
assert.equal(hardwareContext.metadata.data_source, "FIREBASE TEST DATA");
assert.equal(hardwareContext.metadata.test_run_id, testRunId);
assert.equal(hardwareContext.metadata.history_records, 40);
assert.equal(hardwareContext.metadata.fault_records, 4);
assert.equal(hardwareContext.context.history.length, 15, "AI context must keep only the newest 15 readings");
assert.equal(hardwareContext.context.faults.length, 4);
assert.ok(hardwareContext.context.history_summary.count >= 25, "older test readings must be summarized");

await assert.rejects(
  () => writeTestData(createDatabase({
    [TEST_FIREBASE_PATHS.latest]: { timestamp_ms: 1, data_source: "hardware", test_run_id: "hardware" }
  }), dataset),
  (error) => error.code === "UNSAFE_EXISTING_DATA"
);

const mixedDatabase = createDatabase({
  [TEST_FIREBASE_PATHS.history]: {
    other: { data_source: TEST_DATA_SOURCE, test_run_id: "other-run", timestamp_ms: 1 }
  }
});
assert.equal((await inspectTestDataSafety(mixedDatabase, testRunId)).existingRecords, 1);
await writeTestData(mixedDatabase, dataset);
assert.equal(mixedDatabase.nodes.drivers.fc302_01.history.other.test_run_id, "other-run");
const mixedCleanup = await cleanupTestData(mixedDatabase, testRunId, { confirmed: true });
assert.deepEqual(mixedCleanup, { testRunId, latestDeleted: 1, historyDeleted: 40, faultDeleted: 4 });
assert.equal(mixedDatabase.nodes.drivers.fc302_01.history.other.test_run_id, "other-run", "cleanup must preserve another run");

await assert.rejects(
  () => cleanupTestData(emptyDatabase, testRunId),
  (error) => error.code === "CONFIRMATION_REQUIRED"
);
const cleanupResult = await cleanupTestData(emptyDatabase, testRunId, { confirmed: true });
assert.deepEqual(cleanupResult, { testRunId, latestDeleted: 1, historyDeleted: 40, faultDeleted: 4 });
assert.deepEqual(emptyDatabase.nodes.drivers.fc302_01.history, {}, "cleanup must leave no records for the run");
assert.deepEqual(emptyDatabase.nodes.drivers.fc302_01.faults, {}, "cleanup must leave no faults for the run");

console.log("Firebase test-data generator checks passed (mocked Firebase only).");
