function csvCell(value) {
  const text = value == null ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function htmlCell(value) {
  return String(value == null ? "Unavailable" : value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function isoTimestamp(value) {
  const timestamp = Number(value);
  return Number.isFinite(timestamp) && timestamp > 0 ? new Date(timestamp).toISOString() : "";
}

function buildFrequencyTrendSvg(records) {
  const values = records
    .map((record) => Number(record.drive?.frequency_hz))
    .filter((value) => Number.isFinite(value));
  if (!values.length) return '<p>No chart data available.</p>';
  const width = 760;
  const height = 220;
  const padding = 24;
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const range = maximum - minimum || 1;
  const points = values.slice(-60).map((value, index, visibleValues) => {
    const x = padding + (index / Math.max(visibleValues.length - 1, 1)) * (width - padding * 2);
    const y = height - padding - ((value - minimum) / range) * (height - padding * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Frequency trend chart" preserveAspectRatio="none"><line x1="${padding}" y1="${height - padding}" x2="${width - padding}" y2="${height - padding}" stroke="#94a3b8" stroke-width="1"/><polyline points="${points}" fill="none" stroke="#0284c7" stroke-width="3" vector-effect="non-scaling-stroke"/><text x="${padding}" y="${height - 6}" fill="#475569" font-size="11">${minimum.toFixed(2)} Hz</text><text x="${width - padding}" y="${height - 6}" text-anchor="end" fill="#475569" font-size="11">${maximum.toFixed(2)} Hz</text></svg>`;
}

export function buildCsv(records) {
  const rows = records.map((record) => ({
    timestamp: isoTimestamp(record.timestamp_ms),
    device_id: record.device_id,
    data_source: record.quality?.data_source || (record.simulation?.simulated ? "simulated" : "hardware"),
    simulation_scenario: record.simulation?.scenario,
    frequency_hz: record.drive?.frequency_hz,
    voltage_v: record.drive?.voltage_v,
    current_a: record.drive?.current_a,
    power_kw: record.drive?.power_kw,
    torque_nm: record.drive?.torque_nm,
    speed_rpm: record.drive?.speed_rpm,
    ambient_c: record.temperature?.ambient_c,
    motor_surface_c: record.temperature?.motor_surface_c,
    total_rms_g: record.vibration?.total_rms_g,
    peak_g: record.vibration?.peak_g,
    alarm_word: record.drive?.alarm_word,
    warning_word: record.drive?.warning_word
  }));
  const headers = Object.keys(rows[0] || {
    timestamp: "",
    device_id: "",
    data_source: "",
    simulation_scenario: ""
  });
  const csv = [headers.join(","), ...rows.map((row) => headers.map((header) => csvCell(row[header])).join(","))].join("\n");
  return `${csv}\n`;
}

export function downloadCsv(records, filename = "danfoss-drive-monitoring-history.csv") {
  const csv = buildCsv(records);
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function buildPrintHtml(records, title = "Danfoss Drive Monitoring Report", options = {}) {
  const safeTitle = htmlCell(title);
  const dataSource = options.dataMode === "simulated" ? "SIMULATED DATA - NOT CONNECTED TO PHYSICAL DRIVE" : "HARDWARE DATA - RASPBERRY PI 5";
  const sourceDescription = options.dataMode === "simulated"
    ? "This report contains simulated development data and is not a physical drive measurement."
    : "This report contains hardware data received from the Raspberry Pi monitoring application.";
  const rangeDescription = options.dateRange?.from || options.dateRange?.to
    ? `${options.dateRange?.from || "Beginning"} to ${options.dateRange?.to || "Latest"}`
    : "All currently loaded records";
  const rows = records.map((record) => `<tr><td>${htmlCell(new Date(record.timestamp_ms || 0).toLocaleString())}</td><td>${htmlCell(record.drive?.frequency_hz)}</td><td>${htmlCell(record.drive?.current_a)}</td><td>${htmlCell(record.temperature?.motor_surface_c)}</td><td>${htmlCell(record.vibration?.total_rms_g)}</td></tr>`).join("");
  const trendSvg = buildFrequencyTrendSvg(records);
  return `<!doctype html><html><head><title>${safeTitle}</title><style>@page{margin:18mm}body{font:14px Arial;color:#172033;padding:10px}h1{font-size:24px;margin-bottom:8px}h2{font-size:17px;margin:22px 0 8px}.meta{margin:4px 0}.simulated{color:#9a6700;font-weight:700}.chart{width:100%;max-width:760px;height:auto;border:1px solid #cbd5e1;padding:8px}.chart svg{display:block;width:100%;height:auto;min-height:180px}table{border-collapse:collapse;width:100%;margin-top:18px;page-break-inside:auto}thead{display:table-header-group}tr{page-break-inside:avoid;break-inside:avoid}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}th{background:#e2e8f0}footer{margin-top:18px;color:#64748b;font-size:11px}</style></head><body><h1>${safeTitle}</h1><p class="meta ${options.dataMode === "simulated" ? "simulated" : ""}">${htmlCell(dataSource)}</p><p class="meta">${htmlCell(sourceDescription)}</p><p class="meta">Report range: ${htmlCell(rangeDescription)}</p><h2>Frequency trend</h2><div class="chart">${trendSvg}</div><table><thead><tr><th>Timestamp</th><th>Frequency (Hz)</th><th>Current (A)</th><th>Motor surface (deg C)</th><th>Total RMS (g)</th></tr></thead><tbody>${rows || '<tr><td colspan="5">No records available.</td></tr>'}</tbody></table><footer>Danfoss Drive Monitoring • Missing fields are shown as Unavailable.</footer></body></html>`;
}

export function printReport(records, title = "Danfoss Drive Monitoring Report", options = {}) {
  const popup = window.open("", "_blank");
  if (!popup) throw new Error("The report window was blocked by the browser.");
  popup.opener = null;
  popup.document.write(buildPrintHtml(records, title, options));
  popup.document.close();
  popup.focus();
  popup.print();
}
