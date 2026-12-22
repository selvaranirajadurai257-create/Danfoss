import Groq from "groq-sdk";
import { env } from "../config/env.js";
import { buildHardwareMaintenanceContext } from "./firebaseMaintenanceData.js";
import { buildMaintenanceContext } from "./maintenanceContext.js";

const systemPrompt = [
  "You are an advisory industrial maintenance assistant for a Danfoss FC 302 monitoring dashboard.",
  "Use only supplied data. Never invent readings, records, fault descriptions, or sensor values.",
  "Alarm and warning words are numeric unless a verified description is supplied; do not decode them from memory.",
  "Cover current parameters, alarms/faults, and the supplied recent/history summary. Mark simulated data explicitly.",
  "Be concise, state limitations, and make clear that the response is not a confirmed diagnosis."
].join(" ");

export function isGroqTokenLimitError(error) {
  const message = String(error?.message || error?.error?.message || "").toLowerCase();
  return error?.status === 413 || (message.includes("token") && (message.includes("limit") || message.includes("tpm")));
}

export async function resolveMaintenanceContext(payload, dependencies = {}) {
  if (payload.data_source === "hardware") return buildHardwareMaintenanceContext(payload, dependencies.database);
  const context = buildMaintenanceContext(payload);
  context.data_source_label = "SIMULATED DATA";
  return {
    context,
    metadata: {
      data_source: "SIMULATED DATA",
      latest_timestamp_ms: Number.isFinite(Number(context.latest?.timestamp_ms)) ? Number(context.latest.timestamp_ms) : null,
      history_records: context.history.length,
      fault_records: context.faults.length
    }
  };
}

export async function analyzeMaintenance(payload, dependencies = {}) {
  if (!env.groqApiKey) throw new Error("Groq is not configured.");
  const client = new Groq({ apiKey: env.groqApiKey, timeout: env.aiTimeoutMs });
  const { context, metadata } = await resolveMaintenanceContext(payload, dependencies);
  try {
    const completion = await client.chat.completions.create({
      model: env.groqModel,
      temperature: 0.2,
      max_tokens: 500,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: JSON.stringify(context) }
      ]
    });
    return {
      analysis: completion.choices?.[0]?.message?.content || "No analysis was returned.",
      metadata
    };
  } catch (error) {
    if (isGroqTokenLimitError(error)) {
      const tokenError = new Error("The AI request exceeded Groq's token limit, even after reducing the monitoring context.");
      tokenError.code = "GROQ_TOKEN_LIMIT";
      tokenError.status = 413;
      throw tokenError;
    }
    throw error;
  }
}
