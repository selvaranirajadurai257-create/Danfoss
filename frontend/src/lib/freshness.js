export function freshnessLabel(timestamp) {
  if (typeof timestamp !== "number" || !Number.isFinite(timestamp)) return "No live reading";
  const age = Date.now() - timestamp;
  if (age < 0) return "Live";
  if (age < 15000) return "Live";
  if (age < 120000) return "Stale";
  return "Outdated";
}
