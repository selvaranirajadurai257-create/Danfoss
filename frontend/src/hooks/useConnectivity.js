import { useEffect, useMemo, useState } from "react";
import { subscribeToConnection } from "../services/firebase/live";
import { firebaseConfigured } from "../services/firebase/client";

const STALE_AFTER_MS = 15000;

export function useConnectivity(latestTimestamp, enabled) {
  const [browserOnline, setBrowserOnline] = useState(() => navigator.onLine);
  const [firebaseOnline, setFirebaseOnline] = useState(false);

  useEffect(() => {
    const online = () => setBrowserOnline(true);
    const offline = () => setBrowserOnline(false);
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
    };
  }, []);

  useEffect(() => {
    if (!enabled || !firebaseConfigured) return undefined;
    return subscribeToConnection(setFirebaseOnline, () => setFirebaseOnline(false));
  }, [enabled]);

  return useMemo(() => {
    const validTimestamp = typeof latestTimestamp === "number" && Number.isFinite(latestTimestamp);
    const age = validTimestamp ? Math.max(0, Date.now() - latestTimestamp) : null;
    const stale = age === null || age > STALE_AFTER_MS;
    let state = "offline";
    if (browserOnline && firebaseOnline && !stale) state = "online";
    else if (browserOnline && firebaseOnline && validTimestamp) state = "stale";
    else if (browserOnline && !firebaseOnline) state = "connecting";
    return { browserOnline, firebaseOnline, stale, age, state };
  }, [browserOnline, firebaseOnline, latestTimestamp]);
}
