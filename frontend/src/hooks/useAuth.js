import { useEffect, useState } from "react";
import { onAuthStateChanged } from "@firebase/auth";
import { auth, firebaseConfigured } from "../services/firebase/client";

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(firebaseConfigured);

  useEffect(() => {
    if (!firebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }
    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });
  }, []);

  return { user, loading, configured: firebaseConfigured };
}
