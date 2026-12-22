export function isNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

export function formatValue(value, suffix = "", decimals = 1) {
  return isNumber(value) ? `${value.toFixed(decimals)}${suffix}` : "Unavailable";
}

export function formatInteger(value, suffix = "") {
  return isNumber(value) ? `${Math.round(value).toLocaleString()}${suffix}` : "Unavailable";
}

export function formatTimestamp(timestamp) {
  if (!isNumber(timestamp)) return "Unavailable";
  return new Date(timestamp).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "medium"
  });
}

export function formatShortTime(timestamp) {
  if (!isNumber(timestamp)) return "—";
  return new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
