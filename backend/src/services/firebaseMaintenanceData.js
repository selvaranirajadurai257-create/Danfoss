import { getAdminDatabase } from "./firebaseAdmin.js";
import { buildMaintenanceContext } from "./maintenanceContext.js";

export const HARDWARE_FIREBASE_PATHS = Object.freeze({
  latest: "drivers/fc302_01/latest",
  history: "drivers/fc302_01/history",
  faults: "drivers/fc302_01/faults"
});

function createDataError(code, message, status) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  return error;
}

function timestampValue(record) {
  const timestamp = Number(record?.timestamp_ms);
  return Number.isFinite(timestamp) && timestamp > 0 ? timestamp : null;
}

function isMonitoringRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) && (
    value.timestamp_ms !== undefined || value.drive || value.temperature || value.vibration
  );
}

function isTestData(record) {
  return record?.data_source === "TEST_DATA";
}

export function normalizeFirebaseRecords(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const entries = isMonitoringRecord(value)
    ? [[undefined, value]]
    : Object.entries(value).filter(([, record]) => record && typeof record === "object" && !Array.isArray(record));
  return entries
    .map(([id, record]) => ({ ...(id === undefined ? {} : { id }), ...record }))
    .filter((record) => timestampValue(record) !== null);
}

async function readValue(database, path) {
  const snapshot = await database.ref(path).once("value");
  return snapshot.val();
}

export async function readFirebaseMaintenanceData(database = getAdminDatabase()) {
  let values;
  try {
    values = await Promise.all([
      readValue(database, HARDWARE_FIREBASE_PATHS.latest),
      readValue(database, HARDWARE_FIREBASE_PATHS.history),
      readValue(database, HARDWARE_FIREBASE_PATHS.faults)
    ]);
  } catch {
    throw createDataError("FIREBASE_DATA_UNAVAILABLE", "Firebase hardware data is currently unavailable.", 503);
  }

  const latestRecords = normalizeFirebaseRecords(values[0]).sort((a, b) => timestampValue(b) - timestampValue(a));
  const history = normalizeFirebaseRecords(values[1]).sort((a, b) => timestampValue(a) - timestampValue(b));
  const faults = normalizeFirebaseRecords(values[2]).sort((a, b) => timestampValue(b) - timestampValue(a));
  const latest = latestRecords[0] || null;
  if (!latest) throw createDataError("FIREBASE_NO_HARDWARE_DATA", "No valid Firebase hardware readings are available.", 404);

  const allRecords = [latest, ...history, ...faults];
  const hasTestData = allRecords.some(isTestData);
  const hasOtherData = allRecords.some((record) => !isTestData(record));
  if (hasTestData && hasOtherData) {
    throw createDataError("FIREBASE_MIXED_DATA", "Firebase contains mixed test and non-test records; analysis stopped for safety.", 409);
  }

  return { latest, history, faults, sourceLabel: hasTestData ? "FIREBASE TEST DATA" : "FIREBASE HARDWARE DATA" };
}

export async function buildHardwareMaintenanceContext(payload, database) {
  const data = await readFirebaseMaintenanceData(database);
  const context = buildMaintenanceContext({
    question: payload.question,
    data_source: "hardware",
    latest: data.latest,
    history: data.history,
    faults: data.faults
  });
  context.data_source_label = data.sourceLabel;
  return {
    context,
    metadata: {
      data_source: data.sourceLabel,
      latest_timestamp_ms: timestampValue(data.latest),
      history_records: data.history.length,
      fault_records: data.faults.length,
      test_run_id: data.sourceLabel === "FIREBASE TEST DATA" ? data.latest.test_run_id : null
    }
  };
}
