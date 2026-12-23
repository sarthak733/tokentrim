/**
 * Verified LLM provider pricing catalog.
 * Every price in this file traces directly to PRICING_SOURCES.md (checked 2026-12-23).
 *
 * Rules:
 * - Only currently available (non-deprecated, non-retiring) models are included.
 * - Any TODO lever in PRICING_SOURCES.md is left `undefined` so the engine computes $0 saving.
 * - `batchStacksWithCaching` is `true` ONLY where an official provider page confirms stacking.
 * - DeepSeek top-level rates are PEAK prices (Mon-Fri 01:00-04:00 & 06:00-10:00 UTC,
 *   excl. Chinese public holidays); `offPeakRates` holds off-peak rates (50% lower).
 */

export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "hosted_open_weight";

export interface LongContextTier {
  thresholdInputTokens: number;
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
  cacheReadPerMillionUsd?: number;
  cacheWritePerMillionUsd?: number;
}

export interface OffPeakRates {
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
  cacheReadPerMillionUsd?: number;
}

export interface ModelPricing {
  id: string;
  provider: ProviderId;
  providerLabel: string;
  displayName: string;
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
  cacheWritePerMillionUsd?: number;
  cacheReadPerMillionUsd?: number;
  cacheStoragePerMillionPerHourUsd?: number;
  batchDiscountRatio?: number;
  batchStacksWithCaching?: boolean;
  /**
   * Minimum cached-input price as a fraction of standard input price when
   * batch and caching stack (e.g., Google Gemini 3+ caps total discount at 95% => 0.05).
   */
  minStackedCachedInputRatio?: number;
  longContextTier?: LongContextTier;
  /** DeepSeek only: off-peak prices (all hours outside Mon-Fri peak UTC windows). */
  offPeakRates?: OffPeakRates;
  sourceUrl: string;
  checkedAt: string;
}

export interface EffectiveRates {
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
  cacheReadPerMillionUsd?: number;
  cacheWritePerMillionUsd?: number;
  cacheStoragePerMillionPerHourUsd?: number;
  usedLongContextTier: boolean;
  usedOffPeakRates: boolean;
}

export type DeepSeekPriceRole = "current" | "target" | "same";

const CHECKED_DATE = "2026-12-23";

export const MODEL_PRICING: readonly ModelPricing[] = [
  // --- OpenAI (https://developers.openai.com/api/docs/pricing) ---
  {
    id: "gpt-6.3-astra",
    provider: "openai",
    providerLabel: "OpenAI",
    displayName: "GPT-6.3 Astra",
    inputPerMillionUsd: 8.0,
    outputPerMillionUsd: 40.0,
    cacheWritePerMillionUsd: 10.0, // 30m TTL default
    cacheReadPerMillionUsd: 0.4,
    batchDiscountRatio: 0.5,
    batchStacksWithCaching: true,
    longContextTier: {
      thresholdInputTokens: 272_000,
      inputPerMillionUsd: 16.0,
      outputPerMillionUsd: 60.0,
      cacheWritePerMillionUsd: 20.0,
      cacheReadPerMillionUsd: 0.8,
    },
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedAt: CHECKED_DATE,
  },
  {
    id: "gpt-6.2-sol",
    provider: "openai",
    providerLabel: "OpenAI",
    displayName: "GPT-6.2 Sol",
    inputPerMillionUsd: 2.0,
    outputPerMillionUsd: 10.0,
    cacheWritePerMillionUsd: 2.5, // 30m TTL default
    cacheReadPerMillionUsd: 0.1,
    batchDiscountRatio: 0.5,
    batchStacksWithCaching: true,
    longContextTier: {
      thresholdInputTokens: 272_000,
      inputPerMillionUsd: 4.0,
      outputPerMillionUsd: 15.0,
      cacheWritePerMillionUsd: 5.0,
      cacheReadPerMillionUsd: 0.2,
    },
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedAt: CHECKED_DATE,
  },
  {
    id: "gpt-6-luna",
    provider: "openai",
    providerLabel: "OpenAI",
    displayName: "GPT-6 Luna",
    inputPerMillionUsd: 0.1,
    outputPerMillionUsd: 0.5,
    cacheWritePerMillionUsd: 0.125, // 30m TTL default
    cacheReadPerMillionUsd: 0.01,
    batchDiscountRatio: 0.5,
    batchStacksWithCaching: true,
    longContextTier: {
      thresholdInputTokens: 272_000,
      inputPerMillionUsd: 0.2,
      outputPerMillionUsd: 0.75,
      cacheWritePerMillionUsd: 0.25,
      cacheReadPerMillionUsd: 0.02,
    },
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedAt: CHECKED_DATE,
  },

  // --- Anthropic (https://platform.claude.com/docs/en/about-claude/pricing) ---
  {
    id: "claude-fable-5-2",
    provider: "anthropic",
    providerLabel: "Anthropic",
    displayName: "Claude Fable 5.2",
    inputPerMillionUsd: 8.0,
    outputPerMillionUsd: 40.0,
    cacheWritePerMillionUsd: 10.0, // 5m TTL default
    cacheReadPerMillionUsd: 0.2,
    batchDiscountRatio: 0.5,
    batchStacksWithCaching: true,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    checkedAt: CHECKED_DATE,
  },
  {
    id: "claude-opus-5-6",
    provider: "anthropic",
    providerLabel: "Anthropic",
    displayName: "Claude Opus 5.6",
    inputPerMillionUsd: 4.0,
    outputPerMillionUsd: 20.0,
    cacheWritePerMillionUsd: 5.0, // 5m TTL default
    cacheReadPerMillionUsd: 0.2,
    batchDiscountRatio: 0.5,
    batchStacksWithCaching: true,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    checkedAt: CHECKED_DATE,
  },
  {
    id: "claude-sonnet-5-6",
    provider: "anthropic",
    providerLabel: "Anthropic",
    displayName: "Claude Sonnet 5.6",
    inputPerMillionUsd: 2.0,
    outputPerMillionUsd: 10.0,
    cacheWritePerMillionUsd: 2.5, // 5m TTL default
    cacheReadPerMillionUsd: 0.1,
    batchDiscountRatio: 0.5,
    batchStacksWithCaching: true,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    checkedAt: CHECKED_DATE,
  },
  {
    id: "claude-haiku-5-5",
    provider: "anthropic",
    providerLabel: "Anthropic",
    displayName: "Claude Haiku 5.5",
    inputPerMillionUsd: 0.1,
    outputPerMillionUsd: 0.5,
    cacheWritePerMillionUsd: 0.125, // 5m TTL default
    cacheReadPerMillionUsd: 0.01,
    batchDiscountRatio: 0.5,
    batchStacksWithCaching: true,
    longContextTier: {
      thresholdInputTokens: 100_000,
      inputPerMillionUsd: 0.5,
      outputPerMillionUsd: 2.5,
      cacheWritePerMillionUsd: 0.625,
      cacheReadPerMillionUsd: 0.05,
    },
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    checkedAt: CHECKED_DATE,
  },

  // --- Google Gemini API (https://ai.google.dev/gemini-api/docs/pricing) ---
  {
    id: "gemini-4-carbon",
    provider: "google",
    providerLabel: "Google",
    displayName: "Gemini 4 Carbon",
    inputPerMillionUsd: 4.0,
    outputPerMillionUsd: 20.0,
    // Implicit caching only: no write surcharge or storage fee as of 2026-12-23
    cacheReadPerMillionUsd: 0.2,
    // Batch row is TODO in PRICING_SOURCES.md -> saving treated as $0
    batchStacksWithCaching: false,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedAt: CHECKED_DATE,
  },
  {
    id: "gemini-4-hydrogen",
    provider: "google",
    providerLabel: "Google",
    displayName: "Gemini 4 Hydrogen",
    inputPerMillionUsd: 1.5,
    outputPerMillionUsd: 7.5,
    // Implicit caching only: no write surcharge or storage fee as of 2026-12-23
    cacheReadPerMillionUsd: 0.075,
    batchDiscountRatio: 0.5,
    // Gemini 3+ officially stacks cache + batch up to 95% total discount on cached input
    batchStacksWithCaching: true,
    minStackedCachedInputRatio: 0.05,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedAt: CHECKED_DATE,
  },
  {
    id: "gemini-3.5-flash-lite",
    provider: "google",
    providerLabel: "Google",
    displayName: "Gemini 3.5 Flash-Lite",
    inputPerMillionUsd: 0.3,
    outputPerMillionUsd: 2.5,
    cacheReadPerMillionUsd: 0.03,
    cacheStoragePerMillionPerHourUsd: 1.0,
    // Batch row is TODO in PRICING_SOURCES.md -> saving treated as $0
    batchStacksWithCaching: false,
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedAt: CHECKED_DATE,
  },

  // --- Mistral AI (https://mistral.ai/pricing & https://docs.mistral.ai/capabilities/batch) ---
  {
    id: "mistral-large-4-0",
    provider: "mistral",
    providerLabel: "Mistral AI",
    displayName: "Mistral Large 4",
    inputPerMillionUsd: 0.7,
    outputPerMillionUsd: 2.1,
    cacheReadPerMillionUsd: 0.07,
    batchDiscountRatio: 0.5,
    // Stackability is TODO in PRICING_SOURCES.md -> do not stack
    batchStacksWithCaching: false,
    sourceUrl: "https://mistral.ai/pricing",
    checkedAt: CHECKED_DATE,
  },
  {
    id: "mistral-small-4-0-26-03",
    provider: "mistral",
    providerLabel: "Mistral AI",
    displayName: "Mistral Small 4",
    inputPerMillionUsd: 0.15,
    outputPerMillionUsd: 0.6,
    // Prompt caching row is TODO in PRICING_SOURCES.md -> saving treated as $0
    batchDiscountRatio: 0.5,
    batchStacksWithCaching: false,
    sourceUrl: "https://mistral.ai/pricing",
    checkedAt: CHECKED_DATE,
  },
  {
    id: "ministral-3b-2512",
    provider: "mistral",
    providerLabel: "Mistral AI",
    displayName: "Ministral 3 3B",
    inputPerMillionUsd: 0.1,
    outputPerMillionUsd: 0.1,
    // Prompt caching row is TODO in PRICING_SOURCES.md -> saving treated as $0
    batchDiscountRatio: 0.5,
    batchStacksWithCaching: false,
    sourceUrl: "https://mistral.ai/pricing",
    checkedAt: CHECKED_DATE,
  },

  // --- DeepSeek (https://api-docs.deepseek.com/quick_start/pricing) ---
  // Only two active public chat/reasoning models exist on DeepSeek's official page.
  // Top-level rates are PEAK (Mon-Fri 01:00-04:00 & 06:00-10:00 UTC, excl. Chinese public holidays).
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    displayName: "DeepSeek-V4-Pro",
    inputPerMillionUsd: 1.32,
    outputPerMillionUsd: 3.96,
    cacheReadPerMillionUsd: 0.044,
    offPeakRates: {
      inputPerMillionUsd: 0.66,
      outputPerMillionUsd: 1.98,
      cacheReadPerMillionUsd: 0.022,
    },
    // No native Batch API on DeepSeek
    batchStacksWithCaching: false,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedAt: CHECKED_DATE,
  },
  {
    id: "deepseek-flash",
    provider: "deepseek",
    providerLabel: "DeepSeek",
    displayName: "DeepSeek-V4.1-Flash",
    inputPerMillionUsd: 0.3,
    outputPerMillionUsd: 1.2,
    cacheReadPerMillionUsd: 0.006,
    offPeakRates: {
      inputPerMillionUsd: 0.15,
      outputPerMillionUsd: 0.6,
      cacheReadPerMillionUsd: 0.003,
    },
    // No native Batch API on DeepSeek
    batchStacksWithCaching: false,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedAt: CHECKED_DATE,
  },

  // --- Together AI (https://docs.together.ai/docs/serverless/models) ---
  // Batch 50% discount is TODO (applies only to selected models) -> saving treated as $0.
  {
    id: "moonshotai/Kimi-K3.1-Pro",
    provider: "hosted_open_weight",
    providerLabel: "Together AI",
    displayName: "Kimi K3.1 Pro",
    inputPerMillionUsd: 2.0,
    outputPerMillionUsd: 10.0,
    cacheReadPerMillionUsd: 0.2,
    batchStacksWithCaching: false,
    sourceUrl: "https://docs.together.ai/docs/serverless/models",
    checkedAt: CHECKED_DATE,
  },
  {
    id: "zai-org/GLM-5.3",
    provider: "hosted_open_weight",
    providerLabel: "Together AI",
    displayName: "GLM-5.3",
    inputPerMillionUsd: 1.26,
    outputPerMillionUsd: 3.96,
    cacheReadPerMillionUsd: 0.234,
    batchStacksWithCaching: false,
    sourceUrl: "https://docs.together.ai/docs/serverless-models",
    checkedAt: CHECKED_DATE,
  },
  {
    id: "Qwen/Qwen3.5-9B",
    provider: "hosted_open_weight",
    providerLabel: "Together AI",
    displayName: "Qwen3.5 9B",
    inputPerMillionUsd: 0.17,
    outputPerMillionUsd: 0.25,
    // Prompt caching row is TODO in PRICING_SOURCES.md -> saving treated as $0
    batchStacksWithCaching: false,
    sourceUrl: "https://docs.together.ai/docs/serverless-models",
    checkedAt: CHECKED_DATE,
  },
];

export function getModelPricing(
  modelId: string,
  catalog: readonly ModelPricing[] = MODEL_PRICING,
): ModelPricing | undefined {
  return catalog.find((m) => m.id === modelId);
}

export function getModelsByProvider(
  provider: ProviderId,
  catalog: readonly ModelPricing[] = MODEL_PRICING,
): readonly ModelPricing[] {
  return catalog.filter((m) => m.provider === provider);
}

/**
 * Resolves the exact per-1M rates for a request shape, handling:
 * - Long-context pricing thresholds (OpenAI > 272K, Anthropic Haiku 5.5 > 100K)
 * - DeepSeek peak vs off-peak asymmetry:
 *   - "current" (leaving DeepSeek): off-peak baseline
 *   - "target" (switching to DeepSeek): peak target
 *   - "same" (staying on the same DeepSeek model): off-peak for both baseline and optimised
 */
export function resolveEffectiveRates(
  model: ModelPricing,
  avgInputTokens: number,
  deepSeekRole: DeepSeekPriceRole,
): EffectiveRates {
  if (
    model.offPeakRates &&
    (deepSeekRole === "current" || deepSeekRole === "same")
  ) {
    return {
      inputPerMillionUsd: model.offPeakRates.inputPerMillionUsd,
      outputPerMillionUsd: model.offPeakRates.outputPerMillionUsd,
      cacheReadPerMillionUsd: model.offPeakRates.cacheReadPerMillionUsd,
      cacheWritePerMillionUsd: model.cacheWritePerMillionUsd,
      cacheStoragePerMillionPerHourUsd: model.cacheStoragePerMillionPerHourUsd,
      usedLongContextTier: false,
      usedOffPeakRates: true,
    };
  }

  if (
    model.longContextTier &&
    avgInputTokens > model.longContextTier.thresholdInputTokens
  ) {
    return {
      inputPerMillionUsd: model.longContextTier.inputPerMillionUsd,
      outputPerMillionUsd: model.longContextTier.outputPerMillionUsd,
      cacheReadPerMillionUsd: model.longContextTier.cacheReadPerMillionUsd,
      cacheWritePerMillionUsd: model.longContextTier.cacheWritePerMillionUsd,
      cacheStoragePerMillionPerHourUsd: model.cacheStoragePerMillionPerHourUsd,
      usedLongContextTier: true,
      usedOffPeakRates: false,
    };
  }

  return {
    inputPerMillionUsd: model.inputPerMillionUsd,
    outputPerMillionUsd: model.outputPerMillionUsd,
    cacheReadPerMillionUsd: model.cacheReadPerMillionUsd,
    cacheWritePerMillionUsd: model.cacheWritePerMillionUsd,
    cacheStoragePerMillionPerHourUsd: model.cacheStoragePerMillionPerHourUsd,
    usedLongContextTier: false,
    usedOffPeakRates: false,
  };
}
