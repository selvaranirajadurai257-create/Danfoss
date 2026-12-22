import { useEffect, useState } from "react";
import { createSimulationRecord, createSimulationState, normalizeSimulationConfig } from "../services/simulation/simulator";

const emptyState = {
  latestState: { data: null, loading: false, error: null },
  historyState: { data: [], loading: false, error: null },
  faultsState: { data: [], loading: false, error: null },
  connectivity: { browserOnline: true, firebaseOnline: false, stale: false, age: 0, state: "simulated" }
};

export function useSimulatedData(enabled, config) {
  const normalized = normalizeSimulationConfig(config);
  const [state, setState] = useState(emptyState);

  useEffect(() => {
    if (!enabled) {
      setState(emptyState);
      return undefined;
    }
    const initial = createSimulationState(normalized);
    let index = initial.history.length;
    setState({
      latestState: { data: initial.latest, loading: false, error: null },
      historyState: { data: initial.history, loading: false, error: null },
      faultsState: { data: initial.faults, loading: false, error: null },
      connectivity: { browserOnline: navigator.onLine, firebaseOnline: false, stale: false, age: 0, state: "simulated" }
    });
    const timer = window.setInterval(() => {
      setState((current) => {
        const next = createSimulationRecord({
          timestampMs: Date.now(),
          index,
          scenario: normalized.scenario,
          thresholds: normalized.thresholds
        });
        index += 1;
        return {
          latestState: { data: next, loading: false, error: null },
          historyState: { data: [...current.historyState.data, next].slice(-120), loading: false, error: null },
          faultsState: current.faultsState,
          connectivity: { ...current.connectivity, browserOnline: navigator.onLine, state: "simulated" }
        };
      });
    }, normalized.intervalMs);
    return () => window.clearInterval(timer);
  }, [enabled, normalized.intervalMs, normalized.scenario, normalized.thresholds.temperatureWarningC, normalized.thresholds.temperatureCriticalC, normalized.thresholds.vibrationWarningG, normalized.thresholds.vibrationCriticalG]);

  return state;
}

