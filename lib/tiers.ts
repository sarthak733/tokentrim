/**
 * Quality tiers per task type for model downgrade recommendations.
 *
 * TODO (Cost Engine phase): Populate only with placements backed by official
 * docs, public benchmarks, or leaderboards recorded in MODEL_TIERS.md.
 */

export const TASK_TYPES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQUIREMENTS = [
  "must_stay_frontier",
  "good_enough_is_fine",
  "cheapest_that_works",
] as const;

export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export type QualityTier = "frontier" | "mid" | "small";

export interface ModelTierEntry {
  modelId: string;
  tiersByTask: Record<TaskType, QualityTier>;
  sourceUrl: string;
}

export const MODEL_TIERS: readonly ModelTierEntry[] = [];
