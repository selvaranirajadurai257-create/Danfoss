import { onValue, ref } from "@firebase/database";
import { database } from "./client";
import { FIREBASE_PATHS } from "./paths";

export function subscribeToLatest(onData, onError) {
  return onValue(ref(database, FIREBASE_PATHS.latest), (snapshot) => {
    onData(snapshot.exists() ? snapshot.val() : null);
  }, onError);
}

export function subscribeToConnection(onData, onError) {
  return onValue(ref(database, FIREBASE_PATHS.connected), (snapshot) => {
    onData(snapshot.val() === true);
  }, onError);
}
