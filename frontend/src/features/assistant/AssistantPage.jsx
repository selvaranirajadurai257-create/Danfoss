import { useState } from "react";
import { Bot, Send } from "lucide-react";
import Panel from "../../components/common/Panel";
import { requestMaintenanceAnalysis } from "../../services/apiClient";
import { formatTimestamp } from "../../lib/formatters";
import { buildAssistantContext } from "./assistantContext";

export default function AssistantPage({ latest, history, faults, dataMode, assistantAvailable }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [analysisMetadata, setAnalysisMetadata] = useState(null);
  async function submit(event) {
    event.preventDefault();
    if (!assistantAvailable) {
      setError("Sign in with Firebase before using the Groq maintenance assistant. Simulation data remains local-only.");
      return;
    }
    setBusy(true); setError(""); setAnswer(""); setAnalysisMetadata(null);
    try {
      const questionText = question.trim() || "Summarise the current operating condition and suggested checks.";
      const payload = dataMode === "hardware"
        ? { question: questionText, data_source: "hardware" }
        : buildAssistantContext({ question: questionText, data_source: "simulated", latest, history, faults });
      const result = await requestMaintenanceAnalysis(payload);
      setAnswer(result.analysis || "No analysis was returned.");
      setAnalysisMetadata(result.metadata || null);
    } catch (nextError) { setError(nextError.message); }
    finally { setBusy(false); }
  }
  const sourceLabel = analysisMetadata?.data_source || (dataMode === "simulated" ? "SIMULATED DATA" : "FIREBASE HARDWARE DATA");
  const sourceDetails = analysisMetadata
    ? `Latest reading: ${formatTimestamp(analysisMetadata.latest_timestamp_ms)} · ${analysisMetadata.history_records} history records · ${analysisMetadata.fault_records} fault records`
    : dataMode === "simulated" ? "Analysis uses local simulated readings only." : "Analysis retrieves current hardware data directly from Firebase.";
  return <><div className="page-heading"><div><span className="eyebrow">Advisory support</span><h1>AI maintenance assistant</h1><p>AI output is advisory and is not a confirmed diagnosis.</p></div></div><Panel title="Ask about the available monitoring data"><div className={`assistant-source ${dataMode === "simulated" ? "assistant-source-simulated" : "assistant-source-hardware"}`} role="status"><strong>{sourceLabel}</strong><span>{sourceDetails}</span></div>{!assistantAvailable && <div className="notice notice-warning">Authentication is required for the Groq maintenance assistant. Simulation data remains local-only.</div>}<form className="assistant-form" onSubmit={submit}><textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Example: What should I inspect given the latest temperature and vibration condition?" rows="4" /><button className="button button-primary" disabled={busy || !assistantAvailable}><Send size={16} />{busy ? "Analysing..." : "Analyse condition"}</button></form>{error && <div className="notice notice-error">{error}</div>}{answer && <div className="assistant-answer"><Bot size={20} /><div><strong>Advisory analysis</strong><p>{answer}</p></div></div>}</Panel></>;
}
