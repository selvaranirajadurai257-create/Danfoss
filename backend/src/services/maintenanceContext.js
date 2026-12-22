const MAX_HISTORY_RECORDS = 15;
const MAX_FAULT_RECORDS = 12;
const MAX_TEXT_LENGTH = 240;

const DRIVE_FIELDS = [
  "frequency_hz", "voltage_v", "current_a", "power_kw", "torque_nm", "speed_rpm",
  "dc_link_v", "heatsink_c", "control_card_c", "motor_thermal_pct", "inverter_thermal_pct",
  "status_word", "alarm_word", "warning_word", "operating_hours", "running_hours", "energy_kwh"
];
const TEMPERATURE_FIELDS = ["ambient_c", "motor_surface_c", "temperature_rise_c"];
const VIBRATION_FIELDS = ["x_g", "y_g", "z_g", "total_rms_g", "peak_g"];
const QUALITY_FIELDS = ["drive_ok", "temperature_ok", "vibration_ok", "speed_scale_verified", "data_source"];
const SIMULATION_FIELDS = ["simulated", "scenario", "operating_status"];

function copyPresent(source, fields) {
  if (!source || typeof source !== "object") return undefined;
  const result = {};
  for (const field of fields) {
    if (source[field] !== null && source[field] !== undefined) result[field] = source[field];
  }
  return Object.keys(result).length ? result : undefined;
}

function timestampOf(record) {
  return Number.isFinite(Number(record?.timestamp_ms)) ? Number(record.timestamp_ms) : 0;
}

function truncateText(value) {
  return typeof value === "string" ? value.slice(0, MAX_TEXT_LENGTH) : value;
}

export function compactReading(record) {
  if (!record || typeof record !== "object") return null;
  const compact = {};
  if (record.timestamp_ms !== null && record.timestamp_ms !== undefined) compact.timestamp_ms = record.timestamp_ms;
  const drive = copyPresent(record.drive, DRIVE_FIELDS);
  const temperature = copyPresent(record.temperature, TEMPERATURE_FIELDS);
  const vibration = copyPresent(record.vibration, VIBRATION_FIELDS);
  const quality = copyPresent(record.quality, QUALITY_FIELDS);
  const simulation = copyPresent(record.simulation, SIMULATION_FIELDS);
  if (drive) compact.drive = drive;
  if (temperature) compact.temperature = temperature;
  if (vibration) compact.vibration = vibration;
  if (quality) compact.quality = quality;
  if (simulation) compact.simulation = simulation;
  return compact;
}

export function compactFault(record) {
  if (!record || typeof record !== "object") return null;
  const compact = {};
  for (const field of ["timestamp_ms", "alarm_word", "warning_word", "state", "severity", "simulated"]) {
    if (record[field] !== null && record[field] !== undefined) compact[field] = record[field];
  }
  if (record.description !== null && record.description !== undefined) compact.description = truncateText(record.description);
  return compact;
}

function numericStatistics(records, selector) {
  const values = records.map(selector).filter((value) => Number.isFinite(Number(value))).map(Number);
  if (!values.length) return undefined;
  const total = values.reduce((sum, value) => sum + value, 0);
  return {
    count: values.length,
    min: Number(Math.min(...values).toFixed(3)),
    max: Number(Math.max(...values).toFixed(3)),
    average: Number((total / values.length).toFixed(3))
  };
}

export function summarizeHistory(records) {
  const valid = records.filter((record) => record && typeof record === "object");
  if (!valid.length) return undefined;
  const metrics = {
    frequency_hz: numericStatistics(valid, (record) => record.drive?.frequency_hz),
    voltage_v: numericStatistics(valid, (record) => record.drive?.voltage_v),
    current_a: numericStatistics(valid, (record) => record.drive?.current_a),
    power_kw: numericStatistics(valid, (record) => record.drive?.power_kw),
    torque_nm: numericStatistics(valid, (record) => record.drive?.torque_nm),
    speed_rpm: numericStatistics(valid, (record) => record.drive?.speed_rpm),
    motor_surface_c: numericStatistics(valid, (record) => record.temperature?.motor_surface_c),
    total_rms_g: numericStatistics(valid, (record) => record.vibration?.total_rms_g),
    peak_g: numericStatistics(valid, (record) => record.vibration?.peak_g)
  };
  return {
    count: valid.length,
    from_timestamp_ms: Math.min(...valid.map(timestampOf)),
    to_timestamp_ms: Math.max(...valid.map(timestampOf)),
    metrics: Object.fromEntries(Object.entries(metrics).filter(([, value]) => value))
  };
}

export function summarizeFaults(records) {
  const valid = records.filter((record) => record && typeof record === "object");
  if (!valid.length) return undefined;
  const states = {};
  const alarmWords = new Set();
  const warningWords = new Set();
  for (const record of valid) {
    if (record.state !== null && record.state !== undefined) states[record.state] = (states[record.state] || 0) + 1;
    if (record.alarm_word !== null && record.alarm_word !== undefined) alarmWords.add(record.alarm_word);
    if (record.warning_word !== null && record.warning_word !== undefined) warningWords.add(record.warning_word);
  }
  return {
    count: valid.length,
    from_timestamp_ms: Math.min(...valid.map(timestampOf)),
    to_timestamp_ms: Math.max(...valid.map(timestampOf)),
    states,
    alarm_words: [...alarmWords].slice(0, 20),
    warning_words: [...warningWords].slice(0, 20)
  };
}

export function buildMaintenanceContext(payload) {
  const history = Array.isArray(payload?.history)
    ? payload.history.filter((record) => record && typeof record === "object").sort((a, b) => timestampOf(a) - timestampOf(b))
    : [];
  const faults = Array.isArray(payload?.faults)
    ? payload.faults.filter((record) => record && typeof record === "object").sort((a, b) => timestampOf(b) - timestampOf(a))
    : [];
  const olderHistory = history.slice(0, -MAX_HISTORY_RECORDS);
  const olderFaults = faults.slice(MAX_FAULT_RECORDS);
  const suppliedHistorySummary = payload?.history_summary && typeof payload.history_summary === "object" ? payload.history_summary : undefined;
  const suppliedFaultSummary = payload?.fault_summary && typeof payload.fault_summary === "object" ? payload.fault_summary : undefined;
  const historySummary = suppliedHistorySummary || summarizeHistory(olderHistory);
  const faultSummary = suppliedFaultSummary || summarizeFaults(olderFaults);
  const context = {
    question: String(payload?.question || "").trim().slice(0, 800),
    data_source: payload?.data_source === "simulated" ? "simulated" : "hardware",
    latest: compactReading(payload?.latest),
    history: history.slice(-MAX_HISTORY_RECORDS).map(compactReading),
    faults: faults.slice(0, MAX_FAULT_RECORDS).map(compactFault)
  };
  if (historySummary) context.history_summary = historySummary;
  if (faultSummary) context.fault_summary = faultSummary;
  return context;
}

export const maintenanceContextLimits = Object.freeze({ history: MAX_HISTORY_RECORDS, faults: MAX_FAULT_RECORDS });
