export const MONITORING_PATHS = {
  latest: "drivers/fc302_01/latest",
  history: "drivers/fc302_01/history",
  faults: "drivers/fc302_01/faults"
};

export function hasReading(record) {
  return Boolean(record && typeof record === "object" && record.timestamp_ms);
}
