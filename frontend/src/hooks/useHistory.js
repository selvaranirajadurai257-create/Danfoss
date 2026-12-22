import { useEffect, useState } from "react";
import { subscribeToHistory } from "../services/firebase/history";
import { firebaseConfigured } from "../services/firebase/client";

export function useHistory(enabled, limit = 120) {
  const [state, setState] = useState({ data: [], loading: enabled, error: null });

  useEffect(() => {
    if (!enabled || !firebaseConfigured) {
      setState({ data: [], loading: false, error: null });
      return undefined;
    }
    setState({ data: [], loading: true, error: null });
    return subscribeToHistory(
      limit,
      (data) => setState({ data, loading: false, error: null }),
      (error) => setState({ data: [], loading: false, error })
    );
  }, [enabled, limit]);

  return state;
}
