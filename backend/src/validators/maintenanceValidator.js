import { z } from "zod";

const record = z.object({}).passthrough();

export const maintenanceRequestSchema = z.object({
  question: z.string().trim().min(1).max(1000),
  data_source: z.enum(["hardware", "simulated"]).default("hardware"),
  latest: record.nullable(),
  history: z.array(record).max(60),
  history_summary: record.optional(),
  faults: z.array(record).max(40),
  fault_summary: record.optional()
});
