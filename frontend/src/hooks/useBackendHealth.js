import { useEffect, useState } from "react";

const backendUrl = import.meta.env.VITE_BACKEND_URL || (import.meta.env.DEV ? "http://localhost:3001" : "");

export function useBackendHealth(enabled) {
  const [state, setState] = useState({ data: null, loading: enabled, error: null });
  useEffect(() => {
    if (!enabled) {
      setState({ data: null, loading: false, error: null });
      return undefined;
    }
    if (!backendUrl) {
      setState({ data: null, loading: false, error: new Error("Backend URL is not configured for this production build.") });
      return undefined;
    }
    let active = true;
    async function check() {
      try {
        const response = await fetch(`${backendUrl}/health`, { cache: "no-store" });
        const data = await response.json();
        if (active) setState({ data, loading: false, error: response.ok ? null : new Error(data.error || "Backend health check failed") });
      } catch (error) {
        if (active) setState({ data: null, loading: false, error });
      }
    }
    check();
    const timer = window.setInterval(check, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, [enabled]);
  return state;
}
