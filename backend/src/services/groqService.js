import Groq from "groq-sdk";
import { env } from "../config/env.js";

const systemPrompt = [
  "You are an industrial maintenance assistant for a Danfoss FC 302 monitoring dashboard.",
  "Use only the supplied monitoring records. Do not invent readings, fault descriptions, or sensor values.",
  "Alarm and warning words are numeric unless a verified description is supplied; do not decode them from memory.",
  "When data_source is simulated, explicitly say the readings and conditions are development simulations, not physical measurements or confirmed Danfoss faults.",
  "Give concise advisory observations, possible areas to inspect, and data limitations.",
  "Clearly state that your output is advisory and is not a confirmed diagnosis."
].join(" ");

export async function analyzeMaintenance(payload) {
  if (!env.groqApiKey) throw new Error("Groq is not configured.");
  const client = new Groq({ apiKey: env.groqApiKey, timeout: env.aiTimeoutMs });
  const completion = await client.chat.completions.create({
    model: env.groqModel,
    temperature: 0.2,
    max_tokens: 700,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: JSON.stringify(payload) }
    ]
  });
  return completion.choices?.[0]?.message?.content || "No analysis was returned.";
}
