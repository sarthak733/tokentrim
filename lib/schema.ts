import { z } from "zod";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/tiers";

/**
 * Shared Zod schemas for manual workload input and validated LLM intake output.
 * TODO (Intake & Engine phases): Extend with inference flags, lead capture, and report schemas.
 */

export const workloadLineSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(120),
  provider: z.string().min(1),
  modelId: z.string().min(1),
  requestsPerMonth: z.number().int().positive(),
  avgInputTokens: z.number().int().positive(),
  avgOutputTokens: z.number().int().positive(),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
});

export const workloadSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(20),
});

export type WorkloadLine = z.infer<typeof workloadLineSchema>;
export type Workload = z.infer<typeof workloadSchema>;
