import { z } from "zod";

const record = z.object({}).passthrough();

export const maintenanceRequestSchema = z.object({
  question: z.string().trim().min(1).max(1000),
  data_source: z.enum(["hardware", "simulated"]).default("hardware"),
  latest: record.nullable().optional().default(null),
  history: z.array(record).max(60).optional().default([]),
  history_summary: record.optional(),
  faults: z.array(record).max(40).optional().default([]),
  fault_summary: record.optional()
});
