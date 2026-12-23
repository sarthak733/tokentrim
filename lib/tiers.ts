/**
 * Quality tiers per task type for model downgrade and routing recommendations.
 * Every placement matches MODEL_TIERS.md one-for-one.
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

/**
 * Assumed share of "easy" requests eligible to route to a small model per task type.
 * These are documented judgment calls (see MODEL_TIERS.md).
 */
export const ROUTING_EASY_SHARE_BY_TASK: Record<TaskType, number> = {
  classification_extraction: 0.7,
  summarisation: 0.5,
  rag_qa: 0.4,
  chat: 0.4,
  code_generation: 0.25,
  agentic_multi_step: 0.15,
};

/**
 * Tasks where routing easy requests to a small model is allowed as an optional
 * trade-off even when the user selects `must_stay_frontier`.
 * Disabled for `code_generation` and `agentic_multi_step`.
 */
export const FRONTIER_ROUTING_ALLOWED_TASKS: ReadonlySet<TaskType> = new Set([
  "classification_extraction",
  "summarisation",
  "rag_qa",
  "chat",
]);

function uniformTiers(tier: QualityTier): Record<TaskType, QualityTier> {
  return {
    chat: tier,
    classification_extraction: tier,
    summarisation: tier,
    code_generation: tier,
    rag_qa: tier,
    agentic_multi_step: tier,
  };
}

export const MODEL_TIERS: readonly ModelTierEntry[] = [
  // OpenAI
  {
    modelId: "gpt-6.3-astra",
    tiersByTask: uniformTiers("frontier"),
    sourceUrl: "https://developers.openai.com/api/docs/models",
  },
  {
    modelId: "gpt-6.2-sol",
    tiersByTask: uniformTiers("mid"),
    sourceUrl: "https://developers.openai.com/api/docs/models",
  },
  {
    modelId: "gpt-6-luna",
    tiersByTask: uniformTiers("small"),
    sourceUrl: "https://developers.openai.com/api/docs/models",
  },

  // Anthropic
  {
    modelId: "claude-fable-5-2",
    tiersByTask: uniformTiers("frontier"),
    sourceUrl: "https://platform.claude.com/docs/en/models/overview",
  },
  {
    modelId: "claude-opus-5-6",
    tiersByTask: uniformTiers("frontier"),
    sourceUrl: "https://platform.claude.com/docs/en/models/overview",
  },
  {
    modelId: "claude-sonnet-5-6",
    tiersByTask: uniformTiers("mid"),
    sourceUrl: "https://platform.claude.com/docs/en/models/overview",
  },
  {
    modelId: "claude-haiku-5-5",
    tiersByTask: uniformTiers("small"),
    sourceUrl: "https://platform.claude.com/docs/en/models/overview",
  },

  // Google Gemini API
  {
    modelId: "gemini-4-carbon",
    tiersByTask: uniformTiers("frontier"),
    sourceUrl: "https://aistudio.google.com/docs/models",
  },
  {
    modelId: "gemini-4-hydrogen",
    tiersByTask: uniformTiers("mid"),
    sourceUrl: "https://aistudio.google.com/docs/models/gemini-4-hydrogen",
  },
  {
    modelId: "gemini-3.5-flash-lite",
    tiersByTask: uniformTiers("small"),
    sourceUrl: "https://aistudio.google.com/docs/models/gemini-3.5-flash-lite",
  },

  // Mistral AI
  {
    modelId: "mistral-large-4-0",
    tiersByTask: uniformTiers("frontier"),
    sourceUrl: "https://docs.mistral.ai/models/mistral-large-4-0",
  },
  {
    modelId: "mistral-small-4-0-26-03",
    tiersByTask: uniformTiers("mid"),
    sourceUrl: "https://docs.mistral.ai/models/mistral-small-4-0-26-03",
  },
  {
    modelId: "ministral-3b-2512",
    tiersByTask: uniformTiers("small"),
    sourceUrl: "https://docs.mistral.ai/models/ministral-3-3b-25-12",
  },

  // DeepSeek
  {
    modelId: "deepseek-v4-pro",
    tiersByTask: uniformTiers("frontier"),
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
  },
  {
    modelId: "deepseek-flash",
    tiersByTask: {
      chat: "mid",
      classification_extraction: "mid",
      summarisation: "mid",
      code_generation: "mid",
      rag_qa: "mid",
      agentic_multi_step: "small",
    },
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
  },

  // Together AI (Hosted Open-Weight)
  {
    modelId: "moonshotai/Kimi-K3",
    tiersByTask: uniformTiers("frontier"),
    sourceUrl: "https://docs.together.ai/docs/serverless/models",
  },
  {
    modelId: "zai-org/GLM-5.3",
    tiersByTask: {
      chat: "mid",
      classification_extraction: "mid",
      summarisation: "mid",
      code_generation: "frontier",
      rag_qa: "mid",
      agentic_multi_step: "frontier",
    },
    sourceUrl: "https://docs.together.ai/docs/inference/recommended-models",
  },
  {
    modelId: "Qwen/Qwen3.5-9B",
    tiersByTask: uniformTiers("small"),
    sourceUrl: "https://docs.together.ai/docs/inference/recommended-models",
  },
];

export function getTierEntry(
  modelId: string,
  tiers: readonly ModelTierEntry[] = MODEL_TIERS,
): ModelTierEntry | undefined {
  return tiers.find((entry) => entry.modelId === modelId);
}

export function getModelTierForTask(
  modelId: string,
  taskType: TaskType,
  tiers: readonly ModelTierEntry[] = MODEL_TIERS,
): QualityTier | undefined {
  return getTierEntry(modelId, tiers)?.tiersByTask[taskType];
}

export function meetsQualityRequirement(
  tier: QualityTier,
  requirement: QualityRequirement,
): boolean {
  if (requirement === "must_stay_frontier") {
    return tier === "frontier";
  }
  if (requirement === "good_enough_is_fine") {
    return tier === "frontier" || tier === "mid";
  }
  return true;
}

export function getRoutingEasyShare(
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
): number {
  if (
    qualityRequirement === "must_stay_frontier" &&
    !FRONTIER_ROUTING_ALLOWED_TASKS.has(taskType)
  ) {
    return 0;
  }
  return ROUTING_EASY_SHARE_BY_TASK[taskType];
}
