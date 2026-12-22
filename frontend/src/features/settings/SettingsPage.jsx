import Panel from "../../components/common/Panel";
import { DATA_MODES } from "../../services/dataSource";
import { SIMULATION_SCENARIOS } from "../../services/simulation/simulator";

export default function SettingsPage({ user, onLogout, dataMode, onDataModeChange, simulationConfig, onSimulationConfigChange }) {
  const update = (key, value) => onSimulationConfigChange({ ...simulationConfig, [key]: value });
  const updateThreshold = (key, value) => onSimulationConfigChange({ ...simulationConfig, thresholds: { ...simulationConfig.thresholds, [key]: value } });
  return <>
    <div className="page-heading"><div><span className="eyebrow">Configuration</span><h1>Settings</h1><p>Account, data source and development configuration.</p></div></div>
    <Panel title="Data source" subtitle="Switching modes never writes to or changes Firebase records.">
      <div className="mode-selector" role="group" aria-label="Data source">
        <button className={dataMode === DATA_MODES.hardware ? "button button-primary" : "button button-ghost"} onClick={() => onDataModeChange(DATA_MODES.hardware)}>Hardware mode</button>
        <button className={dataMode === DATA_MODES.simulated ? "button button-primary" : "button button-ghost"} onClick={() => onDataModeChange(DATA_MODES.simulated)}>Simulated mode</button>
      </div>
      <p className="muted settings-help">Hardware mode reads <code>drivers/fc302_01</code> and never falls back to simulation. Simulated mode is local-only and never writes those paths.</p>
    </Panel>
    <Panel title="Simulation controls" subtitle="These controls apply only while simulated mode is selected.">
      <div className="settings-form-grid">
        <label>Operating condition<select className="select" value={simulationConfig.scenario} disabled={dataMode !== DATA_MODES.simulated} onChange={(event) => update("scenario", event.target.value)}><option value={SIMULATION_SCENARIOS.normal}>Normal operation</option><option value={SIMULATION_SCENARIOS.warning}>Warning condition</option><option value={SIMULATION_SCENARIOS.fault}>Fault condition</option></select></label>
        <label>Update interval (ms)<input type="number" min="500" max="30000" step="500" value={simulationConfig.intervalMs} disabled={dataMode !== DATA_MODES.simulated} onChange={(event) => update("intervalMs", event.target.value)} /></label>
        <label>Temperature warning (deg C)<input type="number" value={simulationConfig.thresholds.temperatureWarningC} disabled={dataMode !== DATA_MODES.simulated} onChange={(event) => updateThreshold("temperatureWarningC", event.target.value)} /></label>
        <label>Temperature critical (deg C)<input type="number" value={simulationConfig.thresholds.temperatureCriticalC} disabled={dataMode !== DATA_MODES.simulated} onChange={(event) => updateThreshold("temperatureCriticalC", event.target.value)} /></label>
        <label>Vibration warning (g)<input type="number" min="0.01" step="0.01" value={simulationConfig.thresholds.vibrationWarningG} disabled={dataMode !== DATA_MODES.simulated} onChange={(event) => updateThreshold("vibrationWarningG", event.target.value)} /></label>
        <label>Vibration critical (g)<input type="number" min="0.01" step="0.01" value={simulationConfig.thresholds.vibrationCriticalG} disabled={dataMode !== DATA_MODES.simulated} onChange={(event) => updateThreshold("vibrationCriticalG", event.target.value)} /></label>
      </div>
    </Panel>
    <Panel title="Account"><div className="settings-row"><span>Authenticated account</span><strong>{user?.email || "Local simulation"}</strong></div><div className="settings-row"><span>Device</span><strong>fc302_01</strong></div><div className="settings-row"><span>Database root</span><code>drivers/fc302_01</code></div><button className="button button-ghost" onClick={onLogout}>Sign out / return to hardware login</button></Panel>
    <Panel title="Data policy"><p className="muted">The dashboard reads existing Firebase records and does not write monitoring data. Simulation runs in the browser only. Service-worker caching excludes Firebase and backend responses.</p></Panel>
  </>;
}
