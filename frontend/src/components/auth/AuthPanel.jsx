import { useState } from "react";
import { LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "@firebase/auth";
import { auth } from "../../services/firebase/client";

export default function AuthPanel({ configured, configError, onUseSimulation }) {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "signin") await signInWithEmailAndPassword(auth, email, password);
      else await createUserWithEmailAndPassword(auth, email, password);
    } catch (nextError) {
      setError(nextError?.message || "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="brand auth-brand"><div className="brand-mark">DF</div><div><strong>Danfoss Drive Monitoring</strong><span>Industrial operations console</span></div></div>
        <div className="auth-icon"><ShieldCheck size={26} /></div>
        <h1>{configured ? "Sign in to monitor the drive" : "Firebase setup required"}</h1>
        <p className="muted">Monitoring data is private and requires an authenticated Firebase user.</p>
        {!configured ? (
          <div className="notice notice-warning"><LockKeyhole size={17} /><span>{configError}</span></div>
        ) : (
          <form onSubmit={submit} className="auth-form">
            <label><span>Email</span><div className="input-with-icon"><Mail size={17} /><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></div></label>
            <label><span>Password</span><div className="input-with-icon"><LockKeyhole size={17} /><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} autoComplete={mode === "signin" ? "current-password" : "new-password"} /></div></label>
            {error && <div className="notice notice-error">{error}</div>}
            <button className="button button-primary full-width" disabled={busy}>{busy ? "Working..." : mode === "signin" ? "Sign in" : "Create account"}</button>
            <button type="button" className="button button-ghost full-width" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); }}>
              {mode === "signin" ? "Create an account" : "Back to sign in"}
            </button>
          </form>
        )}
        <button type="button" className="button button-ghost full-width simulation-entry" onClick={onUseSimulation}>
          Use simulated data for development
        </button>
        <p className="auth-footnote">Client writes to monitoring paths are disabled by database rules.</p>
      </div>
    </main>
  );
}
