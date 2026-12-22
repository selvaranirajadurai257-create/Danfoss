import assert from "node:assert/strict";
import { buildCsv, buildPrintHtml, downloadCsv, printReport } from "../../frontend/src/services/exportService.js";

const simulatedRecord = {
  timestamp_ms: Date.UTC(2026, 0, 2, 3, 4, 5),
  device_id: 'simulated,fc302_01',
  quality: { data_source: "simulated" },
  simulation: { simulated: true, scenario: "warning" },
  drive: { frequency_hz: 47.5, current_a: 18.2, alarm_word: null, warning_word: 'warning, "test"' },
  temperature: { ambient_c: 27, motor_surface_c: 76 },
  vibration: { total_rms_g: 0.34, peak_g: 0.75 }
};

const csv = buildCsv([simulatedRecord]);
const [header, row] = csv.trimEnd().split("\n");
assert.match(header, /timestamp/);
assert.match(header, /data_source/);
assert.match(header, /simulation_scenario/);
assert.match(row, /2026-01-02T03:04:05\.000Z/);
assert.match(row, /"simulated,fc302_01"/);
assert.match(row, /simulated/);
assert.match(row, /warning/);
assert.match(row, /"warning, ""test"""/);

const emptyCsv = buildCsv([]);
assert.equal(emptyCsv, "timestamp,device_id,data_source,simulation_scenario\n");

const originalDocument = globalThis.document;
const originalCreateObjectUrl = URL.createObjectURL;
const originalRevokeObjectUrl = URL.revokeObjectURL;
let clicked = false;
let downloadedFilename = "";
globalThis.document = {
  createElement() {
    return {
      set href(_value) {},
      set download(value) { downloadedFilename = value; },
      click() { clicked = true; }
    };
  }
};
URL.createObjectURL = () => "blob:danfoss-test";
URL.revokeObjectURL = () => {};
downloadCsv([simulatedRecord]);
assert.equal(clicked, true);
assert.equal(downloadedFilename, "danfoss-drive-monitoring-history.csv");
globalThis.document = originalDocument;
URL.createObjectURL = originalCreateObjectUrl;
URL.revokeObjectURL = originalRevokeObjectUrl;

const missingCsv = buildCsv([{ timestamp_ms: 0, drive: {}, temperature: {}, vibration: {} }]);
assert.match(missingCsv, /,hardware,,/);

const newlineCsv = buildCsv([{ timestamp_ms: 1, drive: { warning_word: "line one\nline two" } }]);
assert.match(newlineCsv, /"line one\nline two"/);

const printHtml = buildPrintHtml([simulatedRecord], "Report <test>", {
  dataMode: "simulated",
  dateRange: { from: "2026-01-01", to: "2026-01-31" }
});
assert.match(printHtml, /Report &lt;test&gt;/);
assert.match(printHtml, /SIMULATED DATA - NOT CONNECTED TO PHYSICAL DRIVE/);
assert.match(printHtml, /Report range: 2026-01-01 to 2026-01-31/);
assert.match(printHtml, /Frequency \(Hz\)/);
assert.match(printHtml, /<svg viewBox="0 0 760 220"/);
assert.match(printHtml, /page-break-inside:avoid/);
assert.match(buildPrintHtml([], "Empty report"), /No records available\./);
assert.match(buildPrintHtml([], "Empty report"), /No chart data available\./);

let printedHtml = "";
let printed = false;
globalThis.window = {
  open() {
    return {
      opener: null,
      document: {
        write(value) { printedHtml = value; },
        close() {}
      },
      focus() {},
      print() { printed = true; }
    };
  }
};
printReport([simulatedRecord], "Browser print test", { dataMode: "simulated" });
assert.equal(printed, true);
assert.match(printedHtml, /SIMULATED DATA - NOT CONNECTED TO PHYSICAL DRIVE/);
delete globalThis.window;

console.log("Export checks passed.");
