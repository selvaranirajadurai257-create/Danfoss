export const SIMULATION_SCENARIOS = Object.freeze({
  normal: "normal",
  warning: "warning",
  fault: "fault"
});

export const DEFAULT_SIMULATION_CONFIG = Object.freeze({
  intervalMs: 2000,
  scenario: SIMULATION_SCENARIOS.normal,
  thresholds: {
    temperatureWarningC: 70,
    temperatureCriticalC: 85,
    vibrationWarningG: 0.25,
    vibrationCriticalG: 0.6
  }
});

const MAX_HISTORY = 120;

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function wave(index, period, amplitude) {
  return Math.sin(index / period) * amplitude;
}

export function normalizeSimulationConfig(config = {}) {
  const thresholds = config.thresholds || {};
  const scenario = Object.values(SIMULATION_SCENARIOS).includes(config.scenario)
    ? config.scenario
    : DEFAULT_SIMULATION_CONFIG.scenario;
  return {
    intervalMs: clamp(Number(config.intervalMs) || DEFAULT_SIMULATION_CONFIG.intervalMs, 500, 30000),
    scenario,
    thresholds: {
      temperatureWarningC: clamp(Number(thresholds.temperatureWarningC) || 70, 1, 200),
      temperatureCriticalC: clamp(Number(thresholds.temperatureCriticalC) || 85, 1, 250),
      vibrationWarningG: clamp(Number(thresholds.vibrationWarningG) || 0.25, 0.01, 20),
      vibrationCriticalG: clamp(Number(thresholds.vibrationCriticalG) || 0.6, 0.01, 40)
    }
  };
}

function conditionFor(record, thresholds) {
  if (record.temperature.motor_surface_c >= thresholds.temperatureCriticalC || record.vibration.total_rms_g >= thresholds.vibrationCriticalG) return "ALARM";
  if (record.temperature.motor_surface_c >= thresholds.temperatureWarningC || record.vibration.total_rms_g >= thresholds.vibrationWarningG) return "WARNING";
  return "NORMAL";
}

export function createSimulationRecord({ timestampMs, index, scenario, thresholds }) {
  const isWarning = scenario === SIMULATION_SCENARIOS.warning;
  const isFault = scenario === SIMULATION_SCENARIOS.fault;
  const frequency = isFault ? 0 : (isWarning ? 47.5 : 50) + wave(index, 9, isWarning ? 0.8 : 0.35);
  const voltage = isFault ? 0 : 400 + wave(index, 13, 2.5);
  const current = isFault ? 0 : (isWarning ? 18 : 12) + wave(index, 7, 0.8);
  const speed = isFault ? 0 : Number((frequency * 60 * 0.985).toFixed(2));
  const power = isFault ? 0 : Number((1.732 * voltage * current * 0.86 / 1000).toFixed(3));
  const temperature = isFault ? 94 + wave(index, 11, 1.2) : (isWarning ? 76 : 52) + wave(index, 15, 1.1);
  const ambient = 27 + wave(index, 19, 0.5);
  const vibration = isFault ? 0.9 + Math.abs(wave(index, 6, 0.12)) : (isWarning ? 0.34 : 0.08) + Math.abs(wave(index, 8, isWarning ? 0.06 : 0.025));
  const peak = vibration * (isFault ? 2.6 : 2.2);
  const torque = speed > 0 ? Number((power * 9550 / speed).toFixed(2)) : 0;
  const record = {
    device_id: "simulated-fc302_01",
    timestamp_ms: timestampMs,
    acquisition_start_ms: timestampMs - 120,
    acquisition_duration_ms: 120,
    drive: {
      frequency_hz: Number(frequency.toFixed(2)),
      voltage_v: Number(voltage.toFixed(2)),
      current_a: Number(current.toFixed(2)),
      power_kw: power,
      torque_nm: torque,
      speed_rpm: speed,
      dc_link_v: isFault ? 0 : 565,
      heatsink_c: Number((temperature + 8).toFixed(2)),
      control_card_c: Number((temperature - 18).toFixed(2)),
      motor_thermal_pct: isFault ? 94 : isWarning ? 72 : 38,
      inverter_thermal_pct: isFault ? 90 : isWarning ? 64 : 32,
      status_word: 0,
      alarm_word: null,
      warning_word: null,
      operating_hours: 1842,
      running_hours: 1294,
      energy_kwh: 8640.5
    },
    temperature: {
      ambient_c: Number(ambient.toFixed(2)),
      motor_surface_c: Number(temperature.toFixed(2)),
      temperature_rise_c: Number((temperature - ambient).toFixed(2))
    },
    vibration: {
      x_g: Number((vibration * 0.7).toFixed(4)),
      y_g: Number((vibration * 0.8).toFixed(4)),
      z_g: Number((vibration * 0.9).toFixed(4)),
      x_rms_g: Number((vibration * 0.55).toFixed(4)),
      y_rms_g: Number((vibration * 0.62).toFixed(4)),
      z_rms_g: Number((vibration * 0.68).toFixed(4)),
      total_rms_g: Number(vibration.toFixed(4)),
      peak_g: Number(peak.toFixed(4)),
      sample_count: 100,
      sample_rate_hz: 100,
      window_seconds: 1
    },
    quality: {
      drive_ok: !isFault,
      temperature_ok: true,
      vibration_ok: true,
      speed_scale_verified: true,
      drive_errors: {},
      sensor_errors: {},
      data_source: "simulated"
    },
    simulation: {
      simulated: true,
      scenario,
      label: "SIMULATED DATA - NOT CONNECTED TO PHYSICAL DRIVE",
      operating_status: isFault ? "Simulated fault condition" : isWarning ? "Simulated warning condition" : "Simulated running"
    }
  };
  const state = conditionFor(record, thresholds);
  if (state !== "NORMAL") {
    record.fault_event = {
      simulated: true,
      state,
      severity: state === "ALARM" ? "critical" : "warning",
      description: state === "ALARM" ? "Simulated test fault condition" : "Simulated test warning condition",
      timestamp_ms: timestampMs
    };
  }
  return record;
}

export function createSimulationFaults({ scenario, now, intervalMs }) {
  if (scenario === SIMULATION_SCENARIOS.normal) return [];
  const state = scenario === SIMULATION_SCENARIOS.fault ? "ALARM" : "WARNING";
  const description = state === "ALARM" ? "Simulated test fault condition" : "Simulated test warning condition";
  return [
    {
      id: "simulation-cleared-1",
      timestamp_ms: now - intervalMs * 18,
      state: "CLEARED",
      severity: "info",
      description: "Simulated test condition cleared",
      simulated: true,
      alarm_word: null,
      warning_word: null
    },
    {
      id: "simulation-active-1",
      timestamp_ms: now - intervalMs * 2,
      state,
      severity: state === "ALARM" ? "critical" : "warning",
      description,
      simulated: true,
      alarm_word: null,
      warning_word: null
    }
  ];
}

export function createSimulationHistory({ count = MAX_HISTORY, now = Date.now(), intervalMs, scenario, thresholds }) {
  return Array.from({ length: count }, (_, offset) => createSimulationRecord({
    timestampMs: now - (count - offset - 1) * intervalMs,
    index: offset,
    scenario,
    thresholds
  }));
}

export function createSimulationState(config) {
  const normalized = normalizeSimulationConfig(config);
  const now = Date.now();
  const history = createSimulationHistory({ ...normalized, now });
  return {
    latest: history[history.length - 1],
    history,
    faults: createSimulationFaults({ ...normalized, now }),
    config: normalized
  };
}

