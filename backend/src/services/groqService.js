import Groq from "groq-sdk";
import { env } from "../config/env.js";
import { buildMaintenanceContext } from "./maintenanceContext.js";

const systemPrompt = [
  "You are an advisory industrial maintenance assistant for a Danfoss FC 302 monitoring dashboard.",
  "Use only supplied data. Never invent readings, records, fault descriptions, or sensor values.",
  "Alarm and warning words are numeric unless a verified description is supplied; do not decode them from memory.",
  "Cover current parameters, alarms/faults, and the supplied recent/history summary. Mark simulated data explicitly.",
  "Be concise, state limitations, and make clear that the response is not a confirmed diagnosis."
].join(" ");

export async function analyzeMaintenance(payload) {
  if (!env.groqApiKey) throw new Error("Groq is not configured.");
  const client = new Groq({ apiKey: env.groqApiKey, timeout: env.aiTimeoutMs });
  const context = buildMaintenanceContext(payload);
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
    return completion.choices?.[0]?.message?.content || "No analysis was returned.";
  } catch (error) {
    const message = String(error?.message || error?.error?.message || "").toLowerCase();
    if (error?.status === 413 || (message.includes("token") && (message.includes("limit") || message.includes("tpm")))) {
      const tokenError = new Error("The AI request exceeded Groq's token limit, even after reducing the monitoring context.");
      tokenError.code = "GROQ_TOKEN_LIMIT";
      tokenError.status = 413;
      throw tokenError;
    }
    throw error;
  }
}
