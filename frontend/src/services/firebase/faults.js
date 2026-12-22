import {
  limitToLast,
  onValue,
  orderByChild,
  query,
  ref
} from "@firebase/database";
import { database } from "./client";
import { FIREBASE_PATHS } from "./paths";

export function subscribeToFaults(limit, onData, onError) {
  const faultsQuery = query(
    ref(database, FIREBASE_PATHS.faults),
    orderByChild("timestamp_ms"),
    limitToLast(limit)
  );
  return onValue(faultsQuery, (snapshot) => {
    const value = snapshot.val();
    const records = value && typeof value === "object"
      ? Object.entries(value).map(([id, record]) => ({ id, ...record }))
      : [];
    onData(records.sort((a, b) => (b.timestamp_ms || 0) - (a.timestamp_ms || 0)));
  }, onError);
}
