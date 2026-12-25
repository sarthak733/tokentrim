import { z } from "zod";
import { getModelPricing } from "@/lib/pricing";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/tiers";

/**
 * Shared Zod schemas for manual workload input, LLM intake validation,
 * lead capture, and public report serialization.
 */

export const MAX_INTAKE_DESCRIPTION_CHARS = 2000;

export const INFERRED_FIELD_NAMES = [
  "label",
  "provider",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixShare",
  "batchableShare",
] as const;

export type InferredFieldName = (typeof INFERRED_FIELD_NAMES)[number];

export const LEAD_INTENTS = [
  "report_email",
  "price_drop_alert",
  "meterline_call",
] as const;

export type LeadIntent = (typeof LEAD_INTENTS)[number];

export const MONTHLY_SPEND_BANDS = [
  "under_500",
  "500_to_2k",
  "2k_to_10k",
  "10k_to_50k",
  "over_50k",
] as const;

export type MonthlySpendBand = (typeof MONTHLY_SPEND_BANDS)[number];

export const MONTHLY_SPEND_BAND_LABELS: Record<MonthlySpendBand, string> = {
  under_500: "Under $500 / month",
  "500_to_2k": "$500 – $2,000 / month",
  "2k_to_10k": "$2,000 – $10,000 / month",
  "10k_to_50k": "$10,000 – $50,000 / month",
  over_50k: "Over $50,000 / month",
};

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

/**
 * Strict catalog-checked workload line schema used by server endpoints
 * (LLM intake output and lead capture recomputation).
 */
export const catalogWorkloadLineSchema = workloadLineSchema.superRefine(
  (line, ctx) => {
    const model = getModelPricing(line.modelId);
    if (!model) {
      ctx.addIssue({
        code: "custom",
        path: ["modelId"],
        message: `Unknown modelId "${line.modelId}".`,
      });
      return;
    }
    if (model.provider !== line.provider) {
      ctx.addIssue({
        code: "custom",
        path: ["provider"],
        message: `Provider "${line.provider}" does not match model "${line.modelId}" (expected "${model.provider}").`,
      });
    }
  },
);

export const catalogWorkloadSchema = z.object({
  lines: z.array(catalogWorkloadLineSchema).min(1).max(20),
});

export const intakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, "Describe your LLM workload first.")
    .max(
      MAX_INTAKE_DESCRIPTION_CHARS,
      `Keep your description under ${MAX_INTAKE_DESCRIPTION_CHARS.toLocaleString()} characters.`,
    ),
});

export const intakeLineSchema = z
  .object({
    label: z.string().trim().min(1).max(120),
    provider: z.string().trim().min(1),
    modelId: z.string().trim().min(1),
    requestsPerMonth: z.number().int().positive().max(1_000_000_000),
    avgInputTokens: z.number().int().positive().max(2_000_000),
    avgOutputTokens: z.number().int().positive().max(2_000_000),
    taskType: z.enum(TASK_TYPES),
    qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
    repeatedPrefixShare: z.number().min(0).max(1),
    batchableShare: z.number().min(0).max(1),
    inferredFields: z.array(z.enum(INFERRED_FIELD_NAMES)).max(10),
    volumeNote: z.string().trim().max(240).default(""),
  })
  .strict()
  .superRefine((line, ctx) => {
    const model = getModelPricing(line.modelId);
    if (!model) {
      ctx.addIssue({
        code: "custom",
        path: ["modelId"],
        message: `Unknown modelId "${line.modelId}".`,
      });
      return;
    }
    if (model.provider !== line.provider) {
      ctx.addIssue({
        code: "custom",
        path: ["provider"],
        message: `Provider "${line.provider}" does not match model "${line.modelId}" (expected "${model.provider}").`,
      });
    }
  });

export const intakeResponseSchema = z
  .object({
    lines: z.array(intakeLineSchema).min(1).max(20),
    notes: z.array(z.string().trim().max(300)).max(5).default([]),
  })
  .strict();

export const leadCaptureRequestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(320),
  companyName: z
    .string()
    .trim()
    .max(120, "Keep company name under 120 characters.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  role: z
    .string()
    .trim()
    .max(120, "Keep role under 120 characters.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  monthlySpendBand: z
    .union([z.enum(MONTHLY_SPEND_BANDS), z.literal("")])
    .optional()
    .transform((v) => (v ? v : undefined)),
  intent: z.enum(LEAD_INTENTS).default("report_email"),
  workload: catalogWorkloadSchema,
});

export type WorkloadLine = z.infer<typeof workloadLineSchema>;
export type Workload = z.infer<typeof workloadSchema>;
export type IntakeLine = z.infer<typeof intakeLineSchema>;
export type IntakeResponse = z.infer<typeof intakeResponseSchema>;
export type LeadCaptureRequest = z.infer<typeof leadCaptureRequestSchema>;
