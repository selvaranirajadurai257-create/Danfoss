import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildAssistantContext } from "../../frontend/src/features/assistant/assistantContext.js";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (relativePath) => fs.readFileSync(path.join(projectRoot, relativePath), "utf8");
const packageJson = JSON.parse(read("frontend/package.json"));
const shell = read("frontend/src/components/layout/AppShell.jsx");
const installButton = read("frontend/src/components/common/InstallAppButton.jsx");
const installHook = read("frontend/src/hooks/useInstallPrompt.js");
const assistantPage = read("frontend/src/features/assistant/AssistantPage.jsx");
const index = read("frontend/index.html");
const viteConfig = read("frontend/vite.config.js");
const client = read("frontend/src/services/firebase/client.js");
const paths = read("frontend/src/services/firebase/paths.js");

assert.equal(Object.hasOwn(packageJson.dependencies, "firebase"), false, "frontend must not pull the Firebase meta-package");
assert.match(index, /src=\"\/src\/main\.jsx\"/);
assert.match(shell, /mobile-view/);
assert.match(shell, /Mobile navigation/);
assert.match(shell, /InstallAppButton/);
assert.match(installHook, /beforeinstallprompt/);
assert.match(installHook, /appinstalled/);
assert.match(installHook, /display-mode: standalone/);
assert.match(installHook, /navigator\.standalone/);
assert.match(installButton, /Installation help/);
assert.match(installButton, /Install instructions/);
assert.match(installHook, /prompt\(\)/);
assert.match(installHook, /userChoice/);
for (const label of ["Overview", "Live parameters", "Temperature", "Vibration", "Historical trends", "Alarms & faults", "Reports", "AI assistant", "Device health", "Settings"]) {
  assert.match(shell, new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
}
for (const path of ["drivers/fc302_01/latest", "drivers/fc302_01/history", "drivers/fc302_01/faults"]) {
  assert.match(paths, new RegExp(path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
}
assert.match(client, /getAuth/);
assert.match(client, /getDatabase/);
assert.doesNotMatch(client, /set\(|push\(|update\(|remove\(/);
assert.match(viteConfig, /runtimeCaching:\s*\[\]/);
assert.match(viteConfig, /display:\s*\"standalone\"/);
assert.match(viteConfig, /#0b1220/);
assert.match(assistantPage, /data_source: "hardware"/);
assert.match(assistantPage, /buildAssistantContext/);
assert.match(assistantPage, /FIREBASE HARDWARE DATA/);
assert.match(assistantPage, /SIMULATED DATA/);
assert.match(assistantPage, /latest_timestamp_ms/);

const history = Array.from({ length: 40 }, (_, index) => ({
  timestamp_ms: index + 1,
  drive: { frequency_hz: 50 + index / 10, voltage_v: 400, current_a: 12, power_kw: 8, torque_nm: 20, speed_rpm: 1470, status_word: 0 },
  temperature: { motor_surface_c: 50 + index / 10 },
  vibration: { total_rms_g: 0.08 + index / 1000, peak_g: 0.18 },
  quality: { drive_ok: true, data_source: "hardware" }
}));
const compactContext = buildAssistantContext({ question: "Summarise history", data_source: "hardware", latest: history.at(-1), history, faults: [] });
assert.equal(compactContext.history.length, 15);
assert.equal(compactContext.history_summary.count, 25);
assert.equal(compactContext.history_summary.metrics.frequency_hz.count, 25);
assert.equal(compactContext.latest.drive.current_a, 12);
assert.ok(JSON.stringify(compactContext).length < JSON.stringify({ history }).length, "assistant context must be smaller than raw history");
console.log("Frontend integration checks passed.");
