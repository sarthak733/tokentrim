/**
 * Pure display helpers, starter example workload, and draft types.
 * Zero cost math lives here — every dollar figure comes from lib/engine.ts.
 */

import {
  MODEL_PRICING,
  getModelPricing,
  type ModelPricing,
  type ProviderId,
} from "@/lib/pricing";
import type { Workload, WorkloadLine } from "@/lib/schema";
import {
  type QualityRequirement,
  type QualityTier,
  type TaskType,
} from "@/lib/tiers";

export interface WorkloadLineDraft {
  id: string;
  label: string;
  provider: string;
  modelId: string;
  requestsPerMonth: string;
  avgInputTokens: string;
  avgOutputTokens: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Stored as whole/decimal percent string (0-100) for human-friendly inputs. */
  repeatedPrefixPercent: string;
  /** Stored as whole/decimal percent string (0-100) for human-friendly inputs. */
  batchablePercent: string;
}

export interface PersistedDraftState {
  lines: WorkloadLineDraft[];
  isExample: boolean;
}

export interface ProviderOption {
  id: ProviderId;
  label: string;
}

export const PROVIDER_OPTIONS: readonly ProviderOption[] = (() => {
  const seen = new Set<ProviderId>();
  const out: ProviderOption[] = [];
  for (const model of MODEL_PRICING) {
    if (!seen.has(model.provider)) {
      seen.add(model.provider);
      out.push({ id: model.provider, label: model.providerLabel });
    }
  }
  return out;
})();

export function getModelsForProvider(provider: string): readonly ModelPricing[] {
  return MODEL_PRICING.filter((m) => m.provider === provider);
}

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat / assistant",
  classification_extraction: "Classification / extraction",
  summarisation: "Summarisation",
  code_generation: "Code generation",
  rag_qa: "RAG / Q&A",
  agentic_multi_step: "Agentic / multi-step",
};

export const QUALITY_REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: "Must stay frontier",
  good_enough_is_fine: "Good enough is fine",
  cheapest_that_works: "Cheapest that works",
};

export const QUALITY_TIER_LABELS: Record<QualityTier, string> = {
  frontier: "Frontier",
  mid: "Mid",
  small: "Small",
};

export function createExampleDraftLines(): WorkloadLineDraft[] {
  return [
    {
      id: "example-support-chat",
      label: "Support chat assistant",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: "40000",
      avgInputTokens: "3000",
      avgOutputTokens: "600",
      taskType: "chat",
      qualityRequirement: "good_enough_is_fine",
      repeatedPrefixPercent: "50",
      batchablePercent: "0",
    },
    {
      id: "example-ticket-tagging",
      label: "Nightly ticket tagging",
      provider: "anthropic",
      modelId: "claude-opus-5-6",
      requestsPerMonth: "200000",
      avgInputTokens: "800",
      avgOutputTokens: "120",
      taskType: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPercent: "40",
      batchablePercent: "100",
    },
  ];
}

export function createBlankLineDraft(id: string): WorkloadLineDraft {
  return {
    id,
    label: "",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: "",
    avgInputTokens: "",
    avgOutputTokens: "",
    taskType: "chat",
    qualityRequirement: "good_enough_is_fine",
    repeatedPrefixPercent: "0",
    batchablePercent: "0",
  };
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed === "") return Number.NaN;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/**
 * Converts string-based form drafts into numeric objects for Zod validation.
 * Performs no cost arithmetic — only percent-string to 0..1 share conversion.
 */
export function draftsToWorkloadInput(lines: readonly WorkloadLineDraft[]): {
  lines: Array<{
    id: string;
    label: string;
    provider: string;
    modelId: string;
    requestsPerMonth: number;
    avgInputTokens: number;
    avgOutputTokens: number;
    taskType: TaskType;
    qualityRequirement: QualityRequirement;
    repeatedPrefixShare: number;
    batchableShare: number;
  }>;
} {
  return {
    lines: lines.map((line) => ({
      id: line.id,
      label: line.label.trim(),
      provider: line.provider,
      modelId: line.modelId,
      requestsPerMonth: parseStrictNumber(line.requestsPerMonth),
      avgInputTokens: parseStrictNumber(line.avgInputTokens),
      avgOutputTokens: parseStrictNumber(line.avgOutputTokens),
      taskType: line.taskType,
      qualityRequirement: line.qualityRequirement,
      repeatedPrefixShare: parseStrictNumber(line.repeatedPrefixPercent) / 100,
      batchableShare: parseStrictNumber(line.batchablePercent) / 100,
    })),
  };
}

export function getExampleWorkload(): Workload {
  const input = draftsToWorkloadInput(createExampleDraftLines());
  return { lines: input.lines as WorkloadLine[] };
}

export function formatUsd(amount: number, opts?: { decimals?: number }): string {
  const decimals = opts?.decimals ?? (amount > 0 && amount < 10 ? 2 : 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

export function formatExactUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatInt(value: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Verified Artificial Analysis Intelligence Index v5.1 scores and effort levels
 * copied verbatim from MODEL_TIERS.md (checked 2026-12-23 / 2026-12-24).
 * Models without a published v5.1 score are omitted so nothing is invented.
 */
export const AA_INTELLIGENCE_INDEX_V51: Record<
  string,
  { score: number; effort: string }
> = {
  "claude-opus-5-6": { score: 65, effort: "Max" },
  "claude-fable-5-2": { score: 62, effort: "Max" },
  "gpt-6.3-astra": { score: 61, effort: "Max" },
  "claude-sonnet-5-6": { score: 59, effort: "Max" },
  "gemini-4-carbon": { score: 55, effort: "High" },
  "gpt-6.2-sol": { score: 54, effort: "Max" },
  "gemini-4-hydrogen": { score: 50, effort: "Xhigh" },
  "moonshotai/Kimi-K3.1-Pro": { score: 43, effort: "Max" },
  "deepseek-flash": { score: 38, effort: "Max" },
  "claude-haiku-5-5": { score: 34, effort: "Max" },
  "mistral-large-4-0": { score: 24, effort: "High" },
  "gpt-6-luna": { score: 24, effort: "Max" },
};

export function describeOptionTradeOff(params: {
  modelId: string;
  tier: QualityTier;
  monthlyListCostUsd: number;
  currentMonthlyUsd: number;
  currentProviderLabel: string;
  optionProviderLabel: string;
  usedLongContextTier: boolean;
  usedOffPeakRates: boolean;
  isCurrent: boolean;
}): string {
  const parts: string[] = [];

  if (params.isCurrent) {
    parts.push("Current model.");
  } else {
    const diff = params.monthlyListCostUsd - params.currentMonthlyUsd;
    if (diff > 0.005) {
      parts.push(`+${formatExactUsd(diff)}/month more than today.`);
    } else if (diff < -0.005) {
      parts.push(`${formatExactUsd(Math.abs(diff))}/month less than today.`);
    } else {
      parts.push("Same monthly list cost as today.");
    }
  }

  const aa = AA_INTELLIGENCE_INDEX_V51[params.modelId];
  if (aa) {
    parts.push(`AA II v5.1: ${aa.score} (${aa.effort}).`);
  }

  if (!params.isCurrent && params.optionProviderLabel !== params.currentProviderLabel) {
    parts.push(
      `Provider change: ${params.currentProviderLabel} → ${params.optionProviderLabel}.`,
    );
  }

  const model = getModelPricing(params.modelId);
  if (model) {
    const unverified: string[] = [];
    if (model.cacheReadPerMillionUsd === undefined) unverified.push("caching");
    if (model.batchDiscountRatio === undefined && model.provider !== "deepseek") {
      unverified.push("batch");
    }
    if (
      model.batchDiscountRatio !== undefined &&
      model.cacheReadPerMillionUsd !== undefined &&
      !model.batchStacksWithCaching
    ) {
      unverified.push("batch+caching stacking");
    }
    if (unverified.length > 0) {
      parts.push(`Unverified ($0): ${unverified.join(", ")}.`);
    }
    if (model.provider === "deepseek" && model.batchDiscountRatio === undefined) {
      parts.push("No native Batch API.");
    }
  }

  if (params.usedLongContextTier) {
    parts.push("Long-context rate tier applies.");
  }
  if (params.usedOffPeakRates) {
    parts.push("Off-peak rate (Mon–Fri peak is 2×).");
  }

  return parts.join(" ");
}

/**
 * Returns plain-English notices for any unverified (TODO) pricing levers
 * affecting a workload line so the user sees "$0" transparently on that line.
 */
export function getLineTodoNotices(
  line: WorkloadLine,
  targetModelId: string,
  routedEasyModelId?: string,
): string[] {
  const notices: string[] = [];
  const checkIds = [targetModelId];
  if (routedEasyModelId && routedEasyModelId !== targetModelId) {
    checkIds.push(routedEasyModelId);
  }

  for (const id of checkIds) {
    const model = getModelPricing(id);
    if (!model) continue;

    if (
      line.repeatedPrefixShare > 0 &&
      model.cacheReadPerMillionUsd === undefined
    ) {
      notices.push(
        `Prompt caching on ${model.displayName}: saving not verified, counted as $0.`,
      );
    }

    if (line.batchableShare > 0 && model.batchDiscountRatio === undefined) {
      if (model.provider === "deepseek") {
        notices.push(
          `Batch pricing on ${model.displayName}: not supported natively by DeepSeek, counted as $0.`,
        );
      } else {
        notices.push(
          `Batch pricing on ${model.displayName}: saving not verified, counted as $0.`,
        );
      }
    }

    if (
      line.batchableShare > 0 &&
      line.repeatedPrefixShare > 0 &&
      model.batchDiscountRatio !== undefined &&
      model.cacheReadPerMillionUsd !== undefined &&
      !model.batchStacksWithCaching
    ) {
      notices.push(
        `Batch + caching stacking on ${model.displayName}: saving not verified, counted as $0 extra (no double-counting).`,
      );
    }
  }

  return notices;
}
