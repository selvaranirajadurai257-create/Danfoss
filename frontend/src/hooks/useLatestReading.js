import { useEffect, useState } from "react";
import { subscribeToLatest } from "../services/firebase/live";
import { firebaseConfigured } from "../services/firebase/client";

export function useLatestReading(enabled) {
  const [state, setState] = useState({ data: null, loading: enabled, error: null });

  useEffect(() => {
    if (!enabled || !firebaseConfigured) {
      setState({ data: null, loading: false, error: null });
      return undefined;
    }
    setState({ data: null, loading: true, error: null });
    return subscribeToLatest(
      (data) => setState({ data, loading: false, error: null }),
      (error) => setState({ data: null, loading: false, error })
    );
  }, [enabled]);

  return state;
}
