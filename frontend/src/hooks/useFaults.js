import { useEffect, useState } from "react";
import { subscribeToFaults } from "../services/firebase/faults";
import { firebaseConfigured } from "../services/firebase/client";

export function useFaults(enabled, limit = 80) {
  const [state, setState] = useState({ data: [], loading: enabled, error: null });

  useEffect(() => {
    if (!enabled || !firebaseConfigured) {
      setState({ data: [], loading: false, error: null });
      return undefined;
    }
    setState({ data: [], loading: true, error: null });
    return subscribeToFaults(
      limit,
      (data) => setState({ data, loading: false, error: null }),
      (error) => setState({ data: [], loading: false, error })
    );
  }, [enabled, limit]);

  return state;
}
