import {
  limitToLast,
  onValue,
  orderByChild,
  query,
  ref
} from "@firebase/database";
import { database } from "./client";
import { FIREBASE_PATHS } from "./paths";

function normalizeRecords(value) {
  if (!value || typeof value !== "object") return [];
  return Object.entries(value)
    .filter(([, record]) => record && typeof record === "object")
    .map(([id, record]) => ({ id, ...record }))
    .sort((a, b) => (a.timestamp_ms || 0) - (b.timestamp_ms || 0));
}

export function subscribeToHistory(limit, onData, onError) {
  const historyQuery = query(
    ref(database, FIREBASE_PATHS.history),
    orderByChild("timestamp_ms"),
    limitToLast(limit)
  );
  return onValue(historyQuery, (snapshot) => onData(normalizeRecords(snapshot.val())), onError);
}
