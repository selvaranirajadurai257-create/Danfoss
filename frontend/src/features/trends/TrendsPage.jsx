import { useMemo, useState } from "react";
import Panel from "../../components/common/Panel";
import TrendChart from "../../components/charts/TrendChart";

const metrics = {
  frequency: ["Frequency", "drive.frequency_hz", "Hz", "#38bdf8"],
  current: ["Current", "drive.current_a", "A", "#a78bfa"],
  voltage: ["Voltage", "drive.voltage_v", "V", "#34d399"],
  power: ["Power", "drive.power_kw", "kW", "#fbbf24"],
  temperature: ["Motor temperature", "temperature.motor_surface_c", "°C", "#fb7185"],
  vibration: ["Vibration RMS", "vibration.total_rms_g", "g", "#f97316"]
};

function valueAt(record, path) { return path.split(".").reduce((value, key) => value?.[key], record); }

export default function TrendsPage({ history }) {
  const [selected, setSelected] = useState("frequency");
  const [label, path, unit, color] = metrics[selected];
  const chart = useMemo(() => history.map((record) => ({ timestamp_ms: record.timestamp_ms, [selected]: valueAt(record, path) })), [history, selected, path]);
  return <><div className="page-heading"><div><span className="eyebrow">Historical analysis</span><h1>Trends</h1><p>Bounded real-time history from Firebase.</p></div></div><Panel title={label} actions={<select className="select" value={selected} onChange={(event) => setSelected(event.target.value)}>{Object.entries(metrics).map(([key, [name]]) => <option key={key} value={key}>{name}</option>)}</select>}><TrendChart data={chart} dataKey={selected} color={color} unit={unit} /></Panel></>;
}
