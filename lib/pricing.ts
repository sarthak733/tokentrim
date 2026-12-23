/**
 * Verified LLM provider pricing catalog.
 *
 * TODO (Cost Engine phase): Populate only with prices verified from official
 * provider pricing pages and record every URL + check date in PRICING_SOURCES.md.
 */

export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "hosted_open_weight";

export interface ModelPricing {
  id: string;
  provider: ProviderId;
  providerLabel: string;
  displayName: string;
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
  cacheWritePerMillionUsd?: number;
  cacheReadPerMillionUsd?: number;
  batchDiscountRatio?: number;
  sourceUrl: string;
  checkedAt: string;
}

export const MODEL_PRICING: readonly ModelPricing[] = [];
