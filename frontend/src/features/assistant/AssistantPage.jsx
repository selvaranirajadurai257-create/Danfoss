import { useState } from "react";
import { Bot, Send } from "lucide-react";
import Panel from "../../components/common/Panel";
import { requestMaintenanceAnalysis } from "../../services/apiClient";

export default function AssistantPage({ latest, history, faults, dataMode, assistantAvailable }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    if (!assistantAvailable) {
      setError("Sign in with Firebase before using the Groq maintenance assistant. Simulation data remains local-only.");
      return;
    }
    setBusy(true); setError(""); setAnswer("");
    try {
      const result = await requestMaintenanceAnalysis({
        question: question.trim() || "Summarise the current operating condition and suggested checks.",
        data_source: dataMode,
        latest: latest ? { timestamp_ms: latest.timestamp_ms, drive: latest.drive, temperature: latest.temperature, vibration: latest.vibration, quality: latest.quality, simulation: latest.simulation } : null,
        history: history.slice(-30).map(({ timestamp_ms, drive, temperature, vibration, quality, simulation }) => ({ timestamp_ms, drive, temperature, vibration, quality, simulation })),
        faults: faults.slice(0, 20).map(({ timestamp_ms, alarm_word, warning_word, state, description, simulated }) => ({ timestamp_ms, alarm_word, warning_word, state, description, simulated }))
      });
      setAnswer(result.analysis || "No analysis was returned.");
    } catch (nextError) { setError(nextError.message); }
    finally { setBusy(false); }
  }
  return <><div className="page-heading"><div><span className="eyebrow">Advisory support</span><h1>AI maintenance assistant</h1><p>AI output is advisory and is not a confirmed diagnosis. {dataMode === "simulated" ? "The supplied context is simulated." : "The supplied context is from hardware mode."}</p></div></div><Panel title="Ask about the available monitoring data">{!assistantAvailable && <div className="notice notice-warning">Authentication is required for the backend Groq request. No simulated readings are sent without a Firebase session.</div>}<form className="assistant-form" onSubmit={submit}><textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Example: What should I inspect given the latest temperature and vibration condition?" rows="4" /><button className="button button-primary" disabled={busy || !assistantAvailable}><Send size={16} />{busy ? "Analysing..." : "Analyse condition"}</button></form>{error && <div className="notice notice-error">{error}</div>}{answer && <div className="assistant-answer"><Bot size={20} /><div><strong>Advisory analysis</strong><p>{answer}</p></div></div>}</Panel></>;
}
