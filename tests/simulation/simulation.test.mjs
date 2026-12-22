import assert from "node:assert/strict";
import {
  DEFAULT_SIMULATION_CONFIG,
  SIMULATION_SCENARIOS,
  createSimulationRecord,
  createSimulationState,
  normalizeSimulationConfig
} from "../../frontend/src/services/simulation/simulator.js";

const normal = createSimulationState(DEFAULT_SIMULATION_CONFIG);
assert.equal(normal.history.length, 120);
assert.equal(normal.latest.simulation.simulated, true);
assert.equal(normal.latest.quality.data_source, "simulated");
assert.equal(normal.faults.length, 0);
assert.ok(normal.latest.drive.power_kw > 0);
assert.ok(normal.latest.drive.speed_rpm > 0);
assert.ok(normal.latest.temperature.motor_surface_c > normal.latest.temperature.ambient_c);

const warning = createSimulationState({ ...DEFAULT_SIMULATION_CONFIG, scenario: SIMULATION_SCENARIOS.warning });
assert.equal(warning.latest.simulation.scenario, "warning");
assert.ok(warning.latest.fault_event);
assert.equal(warning.latest.fault_event.simulated, true);
assert.ok(warning.faults.some((fault) => fault.state === "WARNING"));
assert.ok(warning.faults.some((fault) => fault.state === "CLEARED"));

const fault = createSimulationRecord({
  timestampMs: Date.now(),
  index: 1,
  scenario: SIMULATION_SCENARIOS.fault,
  thresholds: DEFAULT_SIMULATION_CONFIG.thresholds
});
assert.equal(fault.simulation.scenario, "fault");
assert.equal(fault.fault_event.state, "ALARM");
assert.equal(fault.fault_event.simulated, true);
assert.equal(fault.drive.alarm_word, null);
assert.ok(fault.temperature.motor_surface_c >= DEFAULT_SIMULATION_CONFIG.thresholds.temperatureCriticalC);

const bounded = normalizeSimulationConfig({ intervalMs: 1, scenario: "unknown", thresholds: { vibrationCriticalG: 999 } });
assert.equal(bounded.intervalMs, 500);
assert.equal(bounded.scenario, SIMULATION_SCENARIOS.normal);
assert.equal(bounded.thresholds.vibrationCriticalG, 40);

console.log("Simulation provider checks passed.");
