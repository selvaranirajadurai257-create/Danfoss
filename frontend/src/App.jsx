import { lazy, Suspense, useMemo, useState } from "react";
import { signOut } from "@firebase/auth";
import AuthPanel from "./components/auth/AuthPanel";
import AppShell from "./components/layout/AppShell";
import { auth, firebaseConfigError, firebaseConfigured } from "./services/firebase/client";
import { DATA_MODES, readInitialDataMode, saveDataMode } from "./services/dataSource";
import { DEFAULT_SIMULATION_CONFIG, normalizeSimulationConfig } from "./services/simulation/simulator";
import { useAuth } from "./hooks/useAuth";
import { useLatestReading } from "./hooks/useLatestReading";
import { useHistory } from "./hooks/useHistory";
import { useFaults } from "./hooks/useFaults";
import { useConnectivity } from "./hooks/useConnectivity";
import { useBackendHealth } from "./hooks/useBackendHealth";
import { useSimulatedData } from "./hooks/useSimulatedData";

const OverviewPage = lazy(() => import("./features/overview/OverviewPage"));
const LiveParametersPage = lazy(() => import("./features/live-parameters/LiveParametersPage"));
const TemperaturePage = lazy(() => import("./features/temperature/TemperaturePage"));
const VibrationPage = lazy(() => import("./features/vibration/VibrationPage"));
const TrendsPage = lazy(() => import("./features/trends/TrendsPage"));
const AlarmsPage = lazy(() => import("./features/alarms/AlarmsPage"));
const AssistantPage = lazy(() => import("./features/assistant/AssistantPage"));
const HealthPage = lazy(() => import("./features/health/HealthPage"));
const SettingsPage = lazy(() => import("./features/settings/SettingsPage"));
const ReportsPage = lazy(() => import("./features/reports/ReportsPage"));

export default function App() {
  const { user, loading, configured } = useAuth();
  const [dataMode, setDataMode] = useState(readInitialDataMode);
  const [simulationConfig, setSimulationConfig] = useState(DEFAULT_SIMULATION_CONFIG);
  const [view, setView] = useState("overview");
  const hardwareEnabled = dataMode === DATA_MODES.hardware && Boolean(user && configured);
  const simulatedEnabled = dataMode === DATA_MODES.simulated;
  const latestHardwareState = useLatestReading(hardwareEnabled);
  const historyHardwareState = useHistory(hardwareEnabled);
  const faultsHardwareState = useFaults(hardwareEnabled);
  const connectivityHardware = useConnectivity(latestHardwareState.data?.timestamp_ms, hardwareEnabled);
  const simulated = useSimulatedData(simulatedEnabled, simulationConfig);
  const backendHealth = useBackendHealth(hardwareEnabled || simulatedEnabled);
  const latestState = simulatedEnabled ? simulated.latestState : latestHardwareState;
  const historyState = simulatedEnabled ? simulated.historyState : historyHardwareState;
  const faultsState = simulatedEnabled ? simulated.faultsState : faultsHardwareState;
  const connectivity = simulatedEnabled ? simulated.connectivity : connectivityHardware;

  function changeDataMode(nextMode) {
    setDataMode(nextMode);
    saveDataMode(nextMode);
  }

  async function handleLogout() {
    if (auth) await signOut(auth);
    if (dataMode === DATA_MODES.simulated) changeDataMode(DATA_MODES.hardware);
  }

  const page = useMemo(() => {
    const props = {
      latest: latestState.data,
      history: historyState.data,
      faults: faultsState.data,
      connectivity,
      latestState,
      backendHealth,
      dataMode,
      simulationConfig,
      user,
      assistantAvailable: Boolean(user)
    };
    if (view === "live") return <LiveParametersPage {...props} />;
    if (view === "temperature") return <TemperaturePage {...props} />;
    if (view === "vibration") return <VibrationPage {...props} />;
    if (view === "trends") return <TrendsPage {...props} />;
    if (view === "alarms") return <AlarmsPage {...props} />;
    if (view === "reports") return <ReportsPage {...props} />;
    if (view === "assistant") return <AssistantPage {...props} />;
    if (view === "health") return <HealthPage {...props} />;
    if (view === "settings") return <SettingsPage user={user} onLogout={handleLogout} dataMode={dataMode} onDataModeChange={changeDataMode} simulationConfig={simulationConfig} onSimulationConfigChange={(next) => setSimulationConfig(normalizeSimulationConfig(next))} />;
    return <OverviewPage {...props} />;
  }, [view, latestState, historyState.data, faultsState.data, connectivity, backendHealth, dataMode, simulationConfig, user]);

  if (loading && dataMode === DATA_MODES.hardware) return <main className="auth-page"><div className="loading-screen">Checking authentication...</div></main>;
  if (dataMode === DATA_MODES.hardware && !user) return <AuthPanel configured={firebaseConfigured} configError={firebaseConfigError} onUseSimulation={() => changeDataMode(DATA_MODES.simulated)} />;

  const shellUser = user || { email: "Local simulation" };
  return <AppShell view={view} setView={setView} connectionState={connectivity.state} dataMode={dataMode} user={shellUser} onLogout={handleLogout}><Suspense fallback={<div className="loading-screen">Loading dashboard module...</div>}>{page}</Suspense></AppShell>;
}
