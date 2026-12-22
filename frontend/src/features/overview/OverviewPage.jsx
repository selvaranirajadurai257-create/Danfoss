import { CheckCircle2, Clock3, Database, ShieldAlert } from "lucide-react";
import MetricCard from "../../components/common/MetricCard";
import Panel from "../../components/common/Panel";
import TrendChart from "../../components/charts/TrendChart";
import { formatInteger, formatTimestamp, formatValue } from "../../lib/formatters";

export default function OverviewPage({ latest, history, connectivity, latestState, dataMode }) {
  const drive = latest?.drive || {};
  const temperature = latest?.temperature || {};
  const vibration = latest?.vibration || {};
  const quality = latest?.quality || {};
  const chart = history.map((record) => ({
    timestamp_ms: record.timestamp_ms,
    frequency: record.drive?.frequency_hz,
    temperature: record.temperature?.motor_surface_c,
    vibration: record.vibration?.total_rms_g
  }));
  return (
    <>
      <div className="page-heading"><div><span className="eyebrow">Operational overview</span><h1>Danfoss FC 302</h1><p>Live condition monitoring for device <code>fc302_01</code></p></div><div className="last-updated"><Clock3 size={16} /> Last update: {formatTimestamp(latest?.timestamp_ms)}</div></div>
      {latestState.error && <div className="notice notice-error">Firebase could not load the latest reading: {latestState.error.message}</div>}
      {!latest && !latestState.loading && <div className="notice notice-warning"><ShieldAlert size={17} /> No live Firebase reading is available. Values are intentionally not estimated.</div>}
      <div className="metric-grid">
        <MetricCard label="Frequency" value={drive.frequency_hz} unit="Hz" icon="activity" />
        <MetricCard label="Voltage" value={drive.voltage_v} unit="V" icon="voltage" />
        <MetricCard label="Current" value={drive.current_a} unit="A" icon="gauge" />
        <MetricCard label="Power" value={drive.power_kw} unit="kW" icon="voltage" tone="violet" />
        <MetricCard label="Torque" value={drive.torque_nm} unit="Nm" icon="gauge" tone="amber" />
        <MetricCard label="Speed" value={drive.speed_rpm} unit="RPM" icon="activity" tone="green" detail={drive.speed_rpm == null ? "SPEED_SCALE not available" : undefined} />
        <MetricCard label="Motor temperature" value={temperature.motor_surface_c} unit="°C" icon="temperature" tone="red" />
        <MetricCard label="Vibration RMS" value={vibration.total_rms_g} unit="g" icon="activity" tone="amber" />
      </div>
      <div className="dashboard-grid">
        <Panel title="Frequency trend" subtitle="Recent Firebase history; bounded query">
          <TrendChart data={chart} dataKey="frequency" unit="Hz" />
        </Panel>
        <Panel title="Device health" subtitle="Acquisition quality from the monitor">
          <div className="health-list">
            <HealthRow icon={<Database size={17} />} label="Data source" value={dataMode === "simulated" ? "Simulated" : connectivity.state === "online" ? "Firebase connected" : connectivity.state} ok={dataMode === "simulated" || connectivity.state === "online"} />
            <HealthRow icon={<Database size={17} />} label="Firebase connection" value={dataMode === "simulated" ? "Not used" : connectivity.state === "online" ? "Connected" : connectivity.state} ok={dataMode === "simulated" || connectivity.state === "online"} />
            <HealthRow icon={<CheckCircle2 size={17} />} label="Drive acquisition" value={quality.drive_ok === true ? "Healthy" : quality.drive_ok === false ? "Error" : "Unavailable"} ok={quality.drive_ok === true} />
            <HealthRow icon={<CheckCircle2 size={17} />} label="Temperature sensor" value={quality.temperature_ok === true ? "Healthy" : quality.temperature_ok === false ? "Error" : "Unavailable"} ok={quality.temperature_ok === true} />
            <HealthRow icon={<CheckCircle2 size={17} />} label="Vibration sensor" value={quality.vibration_ok === true ? "Healthy" : quality.vibration_ok === false ? "Error" : "Unavailable"} ok={quality.vibration_ok === true} />
            <HealthRow icon={<Clock3 size={17} />} label="Operating hours" value={formatInteger(drive.operating_hours, " h")} />
            <HealthRow icon={<Clock3 size={17} />} label="Acquisition duration" value={formatValue(latest?.acquisition_duration_ms, " ms", 0)} />
          </div>
        </Panel>
      </div>
    </>
  );
}

function HealthRow({ icon, label, value, ok }) {
  return <div className="health-row"><span className={ok ? "health-icon ok" : "health-icon"}>{icon}</span><span>{label}</span><strong>{value}</strong></div>;
}
