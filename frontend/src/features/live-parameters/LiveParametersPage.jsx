import Panel from "../../components/common/Panel";
import { formatValue } from "../../lib/formatters";

const fields = [
  ["frequency_hz", "Frequency", "Hz"], ["voltage_v", "Voltage", "V"], ["current_a", "Current", "A"],
  ["power_kw", "Power", "kW"], ["torque_nm", "Torque", "Nm"], ["speed_rpm", "Speed", "RPM"],
  ["dc_link_v", "DC link", "V"], ["heatsink_c", "Heatsink", "°C"], ["control_card_c", "Control card", "°C"],
  ["motor_thermal_pct", "Motor thermal", "%"], ["inverter_thermal_pct", "Inverter thermal", "%"],
  ["status_word", "Status word", ""], ["alarm_word", "Alarm word", ""], ["warning_word", "Warning word", ""],
  ["operating_hours", "Operating hours", "h"], ["running_hours", "Running hours", "h"], ["energy_kwh", "Energy", "kWh"]
];

export default function LiveParametersPage({ latest }) {
  const drive = latest?.drive || {};
  return <><div className="page-heading"><div><span className="eyebrow">Drive telemetry</span><h1>Live parameters</h1><p>Only values present in the latest Firebase payload are displayed.</p></div></div><Panel title="FC 302 register values" subtitle="Missing registers are shown as unavailable."><div className="parameter-grid">{fields.map(([key, label, unit]) => <div className="parameter-row" key={key}><span>{label}</span><strong>{formatValue(drive[key], unit, 2)}</strong></div>)}</div></Panel></>;
}
