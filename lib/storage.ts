/**
 * Hydration-safe localStorage persistence for workload form drafts.
 * All storage access is wrapped in try/catch to handle private mode,
 * blocked storage, quota limits, or corrupted JSON cleanly.
 */

import { z } from "zod";
import type { PersistedDraftState, WorkloadLineDraft } from "@/lib/defaults";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/lib/tiers";

export const WORKLOAD_STORAGE_KEY = "tokentrim:workload:v1";

const draftLineSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  provider: z.string().min(1),
  modelId: z.string().min(1),
  requestsPerMonth: z.string(),
  avgInputTokens: z.string(),
  avgOutputTokens: z.string(),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixPercent: z.string(),
  batchablePercent: z.string(),
});

const persistedDraftSchema = z.object({
  lines: z.array(draftLineSchema).min(1).max(20),
  isExample: z.boolean(),
});

export function loadWorkloadDraft(
  storage?: Pick<Storage, "getItem">,
): PersistedDraftState | null {
  try {
    const target =
      storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    if (!target) return null;
    const raw = target.getItem(WORKLOAD_STORAGE_KEY);
    if (!raw) return null;
    const json: unknown = JSON.parse(raw);
    const parsed = persistedDraftSchema.safeParse(json);
    if (!parsed.success) return null;
    return {
      lines: parsed.data.lines as WorkloadLineDraft[],
      isExample: parsed.data.isExample,
    };
  } catch {
    return null;
  }
}

export function saveWorkloadDraft(
  state: PersistedDraftState,
  storage?: Pick<Storage, "setItem">,
): boolean {
  try {
    const target =
      storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    if (!target) return false;
    target.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearWorkloadDraft(
  storage?: Pick<Storage, "removeItem">,
): boolean {
  try {
    const target =
      storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    if (!target) return false;
    target.removeItem(WORKLOAD_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
