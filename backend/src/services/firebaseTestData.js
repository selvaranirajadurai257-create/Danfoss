export const TEST_DATA_SOURCE = "TEST_DATA";

export const TEST_FIREBASE_PATHS = Object.freeze({
  latest: "drivers/fc302_01/latest",
  history: "drivers/fc302_01/history",
  faults: "drivers/fc302_01/faults"
});

export const TEST_DATA_COUNTS = Object.freeze({ history: 40, faults: 4 });

const TEST_RUN_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

function generatorError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

export function validateTestRunId(testRunId) {
  if (typeof testRunId !== "string" || !TEST_RUN_ID_PATTERN.test(testRunId)) {
    throw generatorError(
      "INVALID_TEST_RUN_ID",
      "test_run_id must contain only letters, numbers, underscores or hyphens and be 1-64 characters long."
    );
  }
  return testRunId;
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isEmptyNode(value) {
  return value === null || value === undefined || (isObject(value) && Object.keys(value).length === 0);
}

function isMonitoringRecord(value) {
  return isObject(value) && (
    value.timestamp_ms !== undefined ||
    value.timestamp !== undefined ||
    value.data_source !== undefined ||
    value.drive !== undefined ||
    value.temperature !== undefined ||
    value.vibration !== undefined
  );
}

function recordsInNode(value, path) {
  if (isEmptyNode(value)) return [];
  if (isMonitoringRecord(value)) {
    if (path !== TEST_FIREBASE_PATHS.latest) {
      throw generatorError("UNSAFE_DATA_LAYOUT", `${path} is a record, not a child-record collection; no write was performed.`);
    }
    return [{ key: null, record: value }];
  }
  if (!isObject(value)) {
    throw generatorError("UNSAFE_DATA_LAYOUT", `${path} has an unsupported Firebase value; no write was performed.`);
  }
  return Object.entries(value).map(([key, record]) => {
    if (!isObject(record)) {
      throw generatorError("UNSAFE_DATA_LAYOUT", `${path}/${key} has an unsupported Firebase value; no write was performed.`);
    }
    return { key, record };
  });
}

function assertSafeRecord(record, testRunId, location, { latest = false } = {}) {
  if (record?.data_source !== TEST_DATA_SOURCE || typeof record?.test_run_id !== "string") {
    throw generatorError(
      "UNSAFE_EXISTING_DATA",
      `Existing data at ${location} is not explicitly marked TEST_DATA; no write or delete was performed.`
    );
  }
  if (latest && record.test_run_id !== testRunId) {
    throw generatorError(
      "LATEST_OWNERSHIP_CONFLICT",
      `The latest node belongs to test_run_id ${record.test_run_id}; no write or delete was performed.`
    );
  }
}

async function readNode(database, path) {
  const snapshot = await database.ref(path).once("value");
  return snapshot.val();
}

async function readTestDataNodes(database) {
  try {
    return await Promise.all(Object.values(TEST_FIREBASE_PATHS).map((path) => readNode(database, path)));
  } catch {
    throw generatorError("FIREBASE_DATA_UNAVAILABLE", "Firebase could not be read; no write or delete was performed.");
  }
}

function historyKey(testRunId, index) {
  return `test_${testRunId}_history_${String(index + 1).padStart(3, "0")}`;
}

function faultKey(testRunId, index) {
  return `test_${testRunId}_fault_${String(index + 1).padStart(2, "0")}`;
}

function round(value, digits = 3) {
  return Number(value.toFixed(digits));
}

function readingRecord({ testRunId, timestampMs, scenario, current, temperature, vibration, frequency = 50 }) {
  const voltage = 400;
  const powerFactor = round(Math.max(0.72, 0.86 - Math.max(0, current - 5) * 0.012), 3);
  const powerKw = round((Math.sqrt(3) * voltage * current * powerFactor) / 1000, 3);
  const speedRpm = round(1500 * (frequency / 50), 1);
  return {
    data_source: TEST_DATA_SOURCE,
    test_run_id: testRunId,
    timestamp: new Date(timestampMs).toISOString(),
    timestamp_ms: timestampMs,
    current_rms: round(current, 3),
    voltage,
    frequency,
    power_factor: powerFactor,
    scenario,
    drive: {
      frequency_hz: frequency,
      voltage_v: voltage,
      current_a: round(current, 3),
      power_kw: powerKw,
      torque_nm: round((powerKw * 9550) / Math.max(speedRpm, 1), 2),
      speed_rpm: speedRpm,
      power_factor: powerFactor,
      status_word: 0,
      alarm_word: 0,
      warning_word: 0,
      operating_hours: 120,
      running_hours: 98
    },
    // The nested shape is the existing application contract; value_c/value_g retain the required test fields.
    temperature: {
      value_c: round(temperature, 2),
      ambient_c: 25,
      motor_surface_c: round(temperature, 2),
      temperature_rise_c: round(temperature - 25, 2)
    },
    vibration: {
      value_g: round(vibration, 4),
      x_g: round(vibration * 0.8, 4),
      y_g: round(vibration * 0.6, 4),
      z_g: round(vibration * 0.5, 4),
      total_rms_g: round(vibration, 4),
      peak_g: round(vibration * 1.8, 4)
    },
    quality: {
      data_source: TEST_DATA_SOURCE,
      drive_ok: true,
      temperature_ok: temperature < 70,
      vibration_ok: vibration < 0.45,
      speed_scale_verified: true
    },
    simulation: { simulated: false, label: "TEST DATA ONLY" }
  };
}

export function buildTestDataset({ testRunId, startTimestampMs = Date.now() - 39 * 60 * 1000, intervalMs = 60 * 1000 } = {}) {
  validateTestRunId(testRunId);
  if (!Number.isFinite(startTimestampMs) || !Number.isFinite(intervalMs) || intervalMs <= 0) {
    throw generatorError("INVALID_TEST_TIME", "startTimestampMs and intervalMs must be finite, with intervalMs greater than zero.");
  }

  const history = {};
  for (let index = 0; index < TEST_DATA_COUNTS.history; index += 1) {
    let scenario = "normal_operation";
    let current = 4.8 + ((index % 5) - 2) * 0.08;
    let temperature = 42 + ((index % 4) - 1.5) * 0.4;
    let vibration = 0.08 + (index % 3) * 0.004;
    if (index >= 10 && index < 20) {
      scenario = "increasing_temperature";
      temperature = 45 + (index - 10) * 1.35;
    } else if (index >= 20 && index < 30) {
      scenario = "increasing_vibration";
      vibration = 0.12 + (index - 20) * 0.031;
    } else if (index >= 30) {
      scenario = "overcurrent";
      current = 6.8 + (index - 30) * 0.22;
      temperature = 53 + (index - 30) * 0.55;
      vibration = 0.28 + (index - 30) * 0.012;
    }
    const timestampMs = startTimestampMs + index * intervalMs;
    history[historyKey(testRunId, index)] = readingRecord({
      testRunId,
      timestampMs,
      scenario,
      index,
      current,
      temperature,
      vibration
    });
  }

  const historyRecords = Object.values(history);
  const measurementFields = (record) => ({
    data_source: TEST_DATA_SOURCE,
    test_run_id: testRunId,
    timestamp: record.timestamp,
    timestamp_ms: record.timestamp_ms,
    current_rms: record.current_rms,
    voltage: record.voltage,
    temperature: record.temperature,
    vibration: record.vibration,
    frequency: record.frequency,
    power_factor: record.power_factor
  });
  const faults = {
    [faultKey(testRunId, 0)]: {
      ...measurementFields(historyRecords[19]),
      state: "WARNING",
      severity: "medium",
      alarm_word: 1001,
      warning_word: 2001,
      scenario: "increasing_temperature",
      description: "TEST DATA temperature trend event; no Danfoss alarm description is asserted."
    },
    [faultKey(testRunId, 1)]: {
      ...measurementFields(historyRecords[29]),
      state: "WARNING",
      severity: "high",
      alarm_word: 1002,
      warning_word: 2002,
      scenario: "increasing_vibration",
      description: "TEST DATA vibration trend event; no Danfoss alarm description is asserted."
    },
    [faultKey(testRunId, 2)]: {
      ...measurementFields(historyRecords[35]),
      state: "ACTIVE",
      severity: "high",
      alarm_word: 1003,
      warning_word: 2003,
      scenario: "overcurrent",
      description: "TEST DATA overcurrent incident; no Danfoss alarm description is asserted."
    },
    [faultKey(testRunId, 3)]: {
      ...measurementFields(historyRecords[39]),
      state: "CLEARED",
      severity: "high",
      alarm_word: 1003,
      warning_word: 2003,
      scenario: "fault_incident",
      description: "TEST DATA fault incident cleared; no Danfoss alarm description is asserted."
    }
  };

  return {
    latest: history[historyKey(testRunId, TEST_DATA_COUNTS.history - 1)],
    history,
    faults,
    testRunId
  };
}

export async function inspectTestDataSafety(database, testRunId) {
  validateTestRunId(testRunId);
  const [latestValue, historyValue, faultsValue] = await readTestDataNodes(database);
  const nodes = [
    { path: TEST_FIREBASE_PATHS.latest, value: latestValue, latest: true },
    { path: TEST_FIREBASE_PATHS.history, value: historyValue, latest: false },
    { path: TEST_FIREBASE_PATHS.faults, value: faultsValue, latest: false }
  ];
  let existingRecords = 0;
  for (const node of nodes) {
    const records = recordsInNode(node.value, node.path);
    existingRecords += records.length;
    for (const { key, record } of records) {
      assertSafeRecord(record, testRunId, key ? `${node.path}/${key}` : node.path, { latest: node.latest });
    }
  }
  return { safe: true, existingRecords, paths: TEST_FIREBASE_PATHS };
}

async function assertWriteKeysAreSafe(database, dataset) {
  const existingHistory = await readNode(database, TEST_FIREBASE_PATHS.history);
  const existingFaults = await readNode(database, TEST_FIREBASE_PATHS.faults);
  const existingHistoryRecords = recordsInNode(existingHistory, TEST_FIREBASE_PATHS.history);
  const existingFaultRecords = recordsInNode(existingFaults, TEST_FIREBASE_PATHS.faults);
  const historyByKey = new Map(existingHistoryRecords.map(({ key, record }) => [key, record]));
  const faultByKey = new Map(existingFaultRecords.map(({ key, record }) => [key, record]));
  for (const key of Object.keys(dataset.history)) {
    const existing = historyByKey.get(key);
    if (existing && existing.test_run_id !== dataset.testRunId) {
      throw generatorError("RECORD_OWNERSHIP_CONFLICT", `History record ${key} belongs to another run; no write was performed.`);
    }
  }
  for (const key of Object.keys(dataset.faults)) {
    const existing = faultByKey.get(key);
    if (existing && existing.test_run_id !== dataset.testRunId) {
      throw generatorError("RECORD_OWNERSHIP_CONFLICT", `Fault record ${key} belongs to another run; no write was performed.`);
    }
  }
}

export async function writeTestData(database, dataset) {
  validateTestRunId(dataset?.testRunId);
  await inspectTestDataSafety(database, dataset.testRunId);
  await assertWriteKeysAreSafe(database, dataset);
  try {
    await database.ref(TEST_FIREBASE_PATHS.latest).set(dataset.latest);
    for (const [key, record] of Object.entries(dataset.history)) {
      await database.ref(`${TEST_FIREBASE_PATHS.history}/${key}`).set(record);
    }
    for (const [key, record] of Object.entries(dataset.faults)) {
      await database.ref(`${TEST_FIREBASE_PATHS.faults}/${key}`).set(record);
    }
  } catch {
    throw generatorError("FIREBASE_WRITE_FAILED", "Firebase test-data write failed; inspect the target before retrying.");
  }
  return {
    testRunId: dataset.testRunId,
    latestRecords: 1,
    historyRecords: Object.keys(dataset.history).length,
    faultRecords: Object.keys(dataset.faults).length
  };
}

export async function cleanupTestData(database, testRunId, { confirmed = false } = {}) {
  validateTestRunId(testRunId);
  if (confirmed !== true) throw generatorError("CONFIRMATION_REQUIRED", "Cleanup requires explicit confirmation.");
  await inspectTestDataSafety(database, testRunId);
  const [latestValue, historyValue, faultsValue] = await readTestDataNodes(database);
  const latestRecords = recordsInNode(latestValue, TEST_FIREBASE_PATHS.latest);
  const historyRecords = recordsInNode(historyValue, TEST_FIREBASE_PATHS.history);
  const faultRecords = recordsInNode(faultsValue, TEST_FIREBASE_PATHS.faults);
  let latestDeleted = 0;
  let historyDeleted = 0;
  let faultDeleted = 0;
  if (latestRecords[0]?.record.test_run_id === testRunId) {
    await database.ref(TEST_FIREBASE_PATHS.latest).remove();
    latestDeleted = 1;
  }
  for (const { key, record } of historyRecords) {
    if (record.test_run_id === testRunId) {
      await database.ref(`${TEST_FIREBASE_PATHS.history}/${key}`).remove();
      historyDeleted += 1;
    }
  }
  for (const { key, record } of faultRecords) {
    if (record.test_run_id === testRunId) {
      await database.ref(`${TEST_FIREBASE_PATHS.faults}/${key}`).remove();
      faultDeleted += 1;
    }
  }
  return { testRunId, latestDeleted, historyDeleted, faultDeleted };
}
