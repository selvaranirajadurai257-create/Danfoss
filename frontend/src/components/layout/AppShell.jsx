import { Activity, BellRing, Bot, Gauge, HeartPulse, LineChart, Settings, Thermometer, Vibrate } from "lucide-react";
import StatusBadge from "../common/StatusBadge";
import DataSourceBanner from "../common/DataSourceBanner";
import InstallAppButton from "../common/InstallAppButton";

const items = [
  ["overview", "Overview", Gauge],
  ["live", "Live parameters", Activity],
  ["temperature", "Temperature", Thermometer],
  ["vibration", "Vibration", Vibrate],
  ["trends", "Historical trends", LineChart],
  ["alarms", "Alarms & faults", BellRing],
  ["reports", "Reports", LineChart],
  ["assistant", "AI assistant", Bot],
  ["health", "Device health", HeartPulse],
  ["settings", "Settings", Settings]
];

export default function AppShell({ view, setView, connectionState, dataMode, user, onLogout, children }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">DF</div>
          <div>
            <strong>Drive Monitor</strong>
            <span>FC 302 / fc302_01</span>
          </div>
        </div>
        <nav className="nav-list" aria-label="Main navigation">
          {items.map(([id, label, Icon]) => (
            <button key={id} className={view === id ? "nav-item active" : "nav-item"} onClick={() => setView(id)}>
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <InstallAppButton />
          <StatusBadge state={connectionState} />
          <span className="user-email">{user?.email || "Authenticated user"}</span>
          <button className="button button-ghost" onClick={onLogout}>Sign out</button>
        </div>
      </aside>
      <main className="main-content">
        <header className="mobile-header">
          <div className="brand"><div className="brand-mark">DF</div><strong>Drive Monitor</strong></div>
          <div className="mobile-header__actions"><InstallAppButton /><StatusBadge state={connectionState} /></div>
        </header>
        <nav className="mobile-nav" aria-label="Mobile navigation">
          <label htmlFor="mobile-view">Section</label>
          <select id="mobile-view" value={view} onChange={(event) => setView(event.target.value)}>
            {items.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </nav>
        <div className="content-inner"><DataSourceBanner mode={dataMode} />{children}</div>
      </main>
    </div>
  );
}
