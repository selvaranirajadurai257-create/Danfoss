import Panel from "../../components/common/Panel";
import MetricCard from "../../components/common/MetricCard";
import TrendChart from "../../components/charts/TrendChart";

export default function TemperaturePage({ latest, history }) {
  const temperature = latest?.temperature || {};
  const chart = history.map((record) => ({ timestamp_ms: record.timestamp_ms, surface: record.temperature?.motor_surface_c, ambient: record.temperature?.ambient_c, rise: record.temperature?.temperature_rise_c }));
  return <><div className="page-heading"><div><span className="eyebrow">Thermal condition</span><h1>Temperature</h1><p>MLX90614 readings from the monitoring payload.</p></div></div><div className="metric-grid metric-grid-small"><MetricCard label="Ambient" value={temperature.ambient_c} unit="°C" icon="temperature" /><MetricCard label="Motor surface" value={temperature.motor_surface_c} unit="°C" icon="temperature" tone="red" /><MetricCard label="Temperature rise" value={temperature.temperature_rise_c} unit="°C" icon="temperature" tone="amber" /></div><Panel title="Temperature history" subtitle="Recent bounded history"><TrendChart data={chart} dataKey="surface" color="#fb7185" unit="°C" /></Panel></>;
}
