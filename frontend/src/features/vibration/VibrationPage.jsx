import Panel from "../../components/common/Panel";
import MetricCard from "../../components/common/MetricCard";
import TrendChart from "../../components/charts/TrendChart";
import { formatValue } from "../../lib/formatters";

export default function VibrationPage({ latest, history }) {
  const vibration = latest?.vibration || {};
  const chart = history.map((record) => ({ timestamp_ms: record.timestamp_ms, rms: record.vibration?.total_rms_g, peak: record.vibration?.peak_g }));
  return <><div className="page-heading"><div><span className="eyebrow">Mechanical condition</span><h1>Vibration</h1><p>Acceleration values are shown in g, matching the sensor payload. They are not vibration velocity.</p></div></div><div className="metric-grid metric-grid-small"><MetricCard label="X axis" value={vibration.x_g} unit="g" /><MetricCard label="Y axis" value={vibration.y_g} unit="g" /><MetricCard label="Z axis" value={vibration.z_g} unit="g" /><MetricCard label="Total RMS" value={vibration.total_rms_g} unit="g" tone="amber" /><MetricCard label="Peak" value={vibration.peak_g} unit="g" tone="red" /></div><div className="dashboard-grid"><Panel title="RMS / peak history" subtitle="No conversion to mm/s is applied"><TrendChart data={chart} dataKey="rms" color="#fbbf24" unit="g" /></Panel><Panel title="Sampling details"><div className="health-list"><div className="health-row"><span>Sample count</span><strong>{formatValue(vibration.sample_count, "", 0)}</strong></div><div className="health-row"><span>Sample rate</span><strong>{formatValue(vibration.sample_rate_hz, " Hz", 1)}</strong></div><div className="health-row"><span>Window</span><strong>{formatValue(vibration.window_seconds, " s", 2)}</strong></div></div></Panel></div></>;
}
