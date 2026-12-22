import { getApps, initializeApp, applicationDefault } from "firebase-admin/app";
import { getDatabase } from "firebase-admin/database";
import { env } from "../src/config/env.js";
import {
  buildTestDataset,
  cleanupTestData,
  inspectTestDataSafety,
  writeTestData
} from "../src/services/firebaseTestData.js";

function argument(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function usage() {
  console.log("Usage:");
  console.log("  node backend/scripts/firebase-test-data.mjs generate --test-run-id <id> --confirm WRITE_TEST_DATA");
  console.log("  node backend/scripts/firebase-test-data.mjs cleanup --test-run-id <id> --confirm DELETE_TEST_DATA");
  console.log("  node backend/scripts/firebase-test-data.mjs inspect --test-run-id <id>");
}

function database() {
  if (!env.firebaseDatabaseUrl) throw new Error("FIREBASE_DATABASE_URL is not configured.");
  const app = getApps()[0] || initializeApp({ credential: applicationDefault(), databaseURL: env.firebaseDatabaseUrl });
  return getDatabase(app);
}

const [command] = process.argv.slice(2);
const testRunId = argument("--test-run-id");

try {
  if (!command || !testRunId) {
    usage();
    process.exitCode = 2;
  } else if (command === "generate") {
    if (argument("--confirm") !== "WRITE_TEST_DATA") throw new Error("Generation requires --confirm WRITE_TEST_DATA.");
    const result = await writeTestData(database(), buildTestDataset({ testRunId }));
    console.log(`Test data written safely: run=${result.testRunId}, history=${result.historyRecords}, faults=${result.faultRecords}, latest=${result.latestRecords}.`);
  } else if (command === "cleanup") {
    if (argument("--confirm") !== "DELETE_TEST_DATA") throw new Error("Cleanup requires --confirm DELETE_TEST_DATA.");
    const result = await cleanupTestData(database(), testRunId, { confirmed: true });
    console.log(`Test data cleaned safely: run=${result.testRunId}, history=${result.historyDeleted}, faults=${result.faultDeleted}, latest=${result.latestDeleted}.`);
  } else if (command === "inspect") {
    const result = await inspectTestDataSafety(database(), testRunId);
    console.log(`Safety inspection passed: run=${testRunId}, existingRecords=${result.existingRecords}.`);
  } else {
    usage();
    process.exitCode = 2;
  }
} catch (error) {
  console.error(`Test-data operation stopped safely: ${error.message}`);
  process.exitCode = 1;
}
