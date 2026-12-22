export const DATA_MODES = Object.freeze({
  hardware: "hardware",
  simulated: "simulated"
});

const configuredMode = import.meta.env.VITE_DATA_MODE === DATA_MODES.simulated
  ? DATA_MODES.simulated
  : DATA_MODES.hardware;

export function isDataMode(value) {
  return value === DATA_MODES.hardware || value === DATA_MODES.simulated;
}

export function readInitialDataMode() {
  try {
    const saved = window.localStorage.getItem("danfoss-data-mode");
    return isDataMode(saved) ? saved : configuredMode;
  } catch {
    return configuredMode;
  }
}

export function saveDataMode(mode) {
  if (!isDataMode(mode)) return;
  try {
    window.localStorage.setItem("danfoss-data-mode", mode);
  } catch {
    // Local persistence is optional; the current session still works.
  }
}

