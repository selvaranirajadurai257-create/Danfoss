import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (relativePath) => fs.readFileSync(path.join(projectRoot, relativePath), "utf8");
const packageJson = JSON.parse(read("frontend/package.json"));
const shell = read("frontend/src/components/layout/AppShell.jsx");
const index = read("frontend/index.html");
const viteConfig = read("frontend/vite.config.js");
const client = read("frontend/src/services/firebase/client.js");
const paths = read("frontend/src/services/firebase/paths.js");

assert.equal(Object.hasOwn(packageJson.dependencies, "firebase"), false, "frontend must not pull the Firebase meta-package");
assert.match(index, /src=\"\/src\/main\.jsx\"/);
assert.match(shell, /mobile-view/);
assert.match(shell, /Mobile navigation/);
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
console.log("Frontend integration checks passed.");
