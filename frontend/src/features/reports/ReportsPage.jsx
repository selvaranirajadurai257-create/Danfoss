import { useMemo, useState } from "react";
import { FileDown, Printer } from "lucide-react";
import Panel from "../../components/common/Panel";
import { downloadCsv, printReport } from "../../services/exportService";
import { formatTimestamp } from "../../lib/formatters";

export default function ReportsPage({ history, dataMode }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const filtered = useMemo(() => {
    const start = from ? new Date(`${from}T00:00:00`).getTime() : -Infinity;
    const end = to ? new Date(`${to}T23:59:59`).getTime() : Infinity;
    return history.filter((record) => record.timestamp_ms >= start && record.timestamp_ms <= end);
  }, [history, from, to]);
  return <><div className="page-heading"><div><span className="eyebrow">Export center</span><h1>Reports</h1><p>Exports use only the bounded history currently loaded from {dataMode === "simulated" ? "the local simulator" : "Firebase"}.</p></div></div>{dataMode === "simulated" && <div className="notice notice-warning">This report contains simulated development data, not physical drive measurements.</div>}<Panel title="Report range"><div className="report-filters"><label>From<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label><label>To<input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label><span className="report-count">{filtered.length} records</span></div><div className="button-row"><button className="button button-primary" onClick={() => downloadCsv(filtered)}><FileDown size={16} />Export CSV</button><button className="button button-ghost" onClick={() => printReport(filtered, "Danfoss Drive Monitoring Report", { dataMode, dateRange: { from, to } })}><Printer size={16} />Print / Save PDF</button></div></Panel><Panel title="Historical summary"><div className="table-wrap"><table><thead><tr><th>Timestamp</th><th>Frequency</th><th>Current</th><th>Temperature</th><th>Vibration RMS</th></tr></thead><tbody>{filtered.slice(-30).reverse().map((record) => <tr key={record.id || record.timestamp_ms}><td>{formatTimestamp(record.timestamp_ms)}</td><td>{record.drive?.frequency_hz ?? "Unavailable"}</td><td>{record.drive?.current_a ?? "Unavailable"}</td><td>{record.temperature?.motor_surface_c ?? "Unavailable"}</td><td>{record.vibration?.total_rms_g ?? "Unavailable"}</td></tr>)}{!filtered.length && <tr><td colSpan="5" className="empty-cell">No records available for this range.</td></tr>}</tbody></table></div></Panel></>;
}
