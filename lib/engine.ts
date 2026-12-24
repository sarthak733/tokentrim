/**
 * Pure deterministic LLM cost optimization engine.
 * No network calls, no LLM calls, no side effects.
 *
 * Exact lever pipeline per line (never double-counted):
 *   0. Current monthly baseline
 *   1. Model downgrade OR routing (never both on one line; pick whichever saves more)
 *   2. Prompt caching (on the selected target model(s), accounting for cache write & storage)
 *   3. Batch pricing (on batchable share; stacks with caching ONLY when officially confirmed)
 *   4. Meterline committed capacity (flat 20% off optimised list price, shown separately)
 */

import {
  MODEL_PRICING,
  getModelPricing,
  resolveEffectiveRates,
  type DeepSeekPriceRole,
  type EffectiveRates,
  type ModelPricing,
} from "@/lib/pricing";
import type { Workload, WorkloadLine } from "@/lib/schema";
import {
  MODEL_TIERS,
  getModelTierForTask,
  getRoutingEasyShare,
  meetsQualityRequirement,
  type ModelTierEntry,
  type QualityTier,
} from "@/lib/tiers";

export const DEFAULT_CACHE_HIT_RATE = 0.9;
export const METERLINE_COMMITMENT_DISCOUNT_RATIO = 0.2;
export const HOURS_PER_MONTH = 730;
const TOKENS_PER_MILLION = 1_000_000;

export interface EngineStatus {
  implemented: true;
  deterministicOnly: true;
}

export function getEngineStatus(): EngineStatus {
  return {
    implemented: true,
    deterministicOnly: true,
  };
}

export interface EngineOptions {
  /** Override catalog (defaults to verified MODEL_PRICING). */
  catalog?: readonly ModelPricing[];
  /** Override quality tiers (defaults to MODEL_TIERS). */
  tiers?: readonly ModelTierEntry[];
  /**
   * Fraction of repeated-prefix input tokens assumed to be cache reads.
   * The remainder (1 - cacheHitRate) is billed at the cache write price (or base input if none).
   * Default: 0.90.
   */
  cacheHitRate?: number;
}

export interface LeverSavingsBreakdown {
  downgradeUsd: number;
  routingUsd: number;
  cachingUsd: number;
  batchUsd: number;
}

export interface ModelComparisonOption {
  modelId: string;
  displayName: string;
  providerLabel: string;
  tier: QualityTier;
  monthlyListCostUsd: number;
  usedLongContextTier: boolean;
  usedOffPeakRates: boolean;
}

export type SelectedPrimaryLever = "none" | "downgrade" | "routing";

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  currentModelId: string;
  currentModelName: string;
  currentMonthlyUsd: number;
  selectedLever: SelectedPrimaryLever;
  isOptionalFrontierRoutingTradeoff: boolean;
  targetModelId: string;
  targetModelName: string;
  routedEasyModelId?: string;
  routedEasyModelName?: string;
  routedEasyShare: number;
  savings: LeverSavingsBreakdown;
  totalLeverSavingsUsd: number;
  optimisedMonthlyUsd: number;
  annualSavingsUsd: number;
  /** Shown separately — NOT folded into optimisedMonthlyUsd or totalLeverSavingsUsd. */
  meterlineCommitmentDiscountUsd: number;
  postMeterlineMonthlyUsd: number;
  reason: string;
  notes: string[];
  topThreeOptions: ModelComparisonOption[];
}

export interface WorkloadOptimizationResult {
  lines: LineOptimizationResult[];
  currentMonthlyUsd: number;
  optimisedMonthlyUsd: number;
  totalLeverSavingsUsd: number;
  annualSavingsUsd: number;
  savingsByLever: LeverSavingsBreakdown;
  /** Shown separately — NOT folded into optimisedMonthlyUsd or totalLeverSavingsUsd. */
  meterlineCommitmentDiscountUsd: number;
  postMeterlineMonthlyUsd: number;
  assumptions: {
    cacheHitRate: number;
    meterlineDiscountRatio: number;
    hoursPerMonth: number;
  };
}

interface TrafficSlice {
  model: ModelPricing;
  share: number;
  deepSeekRole: DeepSeekPriceRole;
}

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function calculateUncachedCost(
  rates: EffectiveRates,
  inputTokensMillions: number,
  outputTokensMillions: number,
): number {
  return (
    inputTokensMillions * rates.inputPerMillionUsd +
    outputTokensMillions * rates.outputPerMillionUsd
  );
}

function calculatePostCacheCost(
  rates: EffectiveRates,
  avgInputTokens: number,
  inputTokensMillions: number,
  outputTokensMillions: number,
  repeatedPrefixShare: number,
  cacheHitRate: number,
): { costUsd: number; applied: boolean } {
  const uncachedCost = calculateUncachedCost(
    rates,
    inputTokensMillions,
    outputTokensMillions,
  );

  if (repeatedPrefixShare <= 0 || rates.cacheReadPerMillionUsd === undefined) {
    return { costUsd: uncachedCost, applied: false };
  }

  const uncachedInputM = inputTokensMillions * (1 - repeatedPrefixShare);
  const repeatedPrefixM = inputTokensMillions * repeatedPrefixShare;
  const cacheReadM = repeatedPrefixM * cacheHitRate;
  const cacheWriteM = repeatedPrefixM * (1 - cacheHitRate);

  const writePrice =
    rates.cacheWritePerMillionUsd ?? rates.inputPerMillionUsd;

  const storageUsd =
    rates.cacheStoragePerMillionPerHourUsd !== undefined
      ? ((avgInputTokens * repeatedPrefixShare) / TOKENS_PER_MILLION) *
        rates.cacheStoragePerMillionPerHourUsd *
        HOURS_PER_MONTH
      : 0;

  const cachedCost =
    uncachedInputM * rates.inputPerMillionUsd +
    cacheReadM * rates.cacheReadPerMillionUsd +
    cacheWriteM * writePrice +
    outputTokensMillions * rates.outputPerMillionUsd +
    storageUsd;

  // Never recommend caching if it increases cost
  if (cachedCost >= uncachedCost) {
    return { costUsd: uncachedCost, applied: false };
  }

  return { costUsd: cachedCost, applied: true };
}

function calculatePostBatchCost(
  model: ModelPricing,
  rates: EffectiveRates,
  uncachedCost: number,
  postCacheCost: number,
  batchableShare: number,
  repeatedPrefixShare: number,
  cacheHitRate: number,
  inputTokensMillions: number,
  outputTokensMillions: number,
): number {
  if (
    batchableShare <= 0 ||
    model.batchDiscountRatio === undefined ||
    model.batchDiscountRatio <= 0
  ) {
    return postCacheCost;
  }

  const keepFactor = 1 - model.batchDiscountRatio;
  const nonBatchShare = 1 - batchableShare;
  const nonBatchCost = nonBatchShare * postCacheCost;

  let batchShareCost: number;
  if (model.batchStacksWithCaching) {
    // Officially confirmed stacking (e.g., OpenAI, Anthropic, Google Gemini 3+).
    // Respect optional floor on cached read tokens (e.g., Gemini 3+ 95% total cap => 0.05x).
    if (
      model.minStackedCachedInputRatio !== undefined &&
      rates.cacheReadPerMillionUsd !== undefined &&
      repeatedPrefixShare > 0
    ) {
      const uncachedInputM = inputTokensMillions * (1 - repeatedPrefixShare);
      const repeatedPrefixM = inputTokensMillions * repeatedPrefixShare;
      const cacheReadM = repeatedPrefixM * cacheHitRate;
      const cacheWriteM = repeatedPrefixM * (1 - cacheHitRate);
      const writePrice =
        rates.cacheWritePerMillionUsd ?? rates.inputPerMillionUsd;
      const minReadPrice =
        rates.inputPerMillionUsd * model.minStackedCachedInputRatio;
      const stackedReadPrice = Math.max(
        rates.cacheReadPerMillionUsd * keepFactor,
        minReadPrice,
      );
      const fullStackedBatchCost =
        uncachedInputM * rates.inputPerMillionUsd * keepFactor +
        cacheReadM * stackedReadPrice +
        cacheWriteM * writePrice * keepFactor +
        outputTokensMillions * rates.outputPerMillionUsd * keepFactor;
      batchShareCost = batchableShare * Math.min(fullStackedBatchCost, postCacheCost);
    } else {
      batchShareCost = batchableShare * postCacheCost * keepFactor;
    }
  } else {
    // Do NOT stack unless an official page explicitly confirms it.
    // On the batchable share, take the better single discount (never both).
    const batchOnlyCost = uncachedCost * keepFactor;
    batchShareCost = batchableShare * Math.min(batchOnlyCost, postCacheCost);
  }

  const totalCost = nonBatchCost + batchShareCost;
  return Math.min(totalCost, postCacheCost);
}

function roundMoney(value: number): number {
  return Math.abs(value) < 1e-12 ? 0 : value;
}

export function analyzeWorkloadLine(
  line: WorkloadLine,
  options: EngineOptions = {},
): LineOptimizationResult {
  const catalog = options.catalog ?? MODEL_PRICING;
  const tiers = options.tiers ?? MODEL_TIERS;
  const cacheHitRate = clampUnit(
    options.cacheHitRate ?? DEFAULT_CACHE_HIT_RATE,
  );
  const repeatedPrefixShare = clampUnit(line.repeatedPrefixShare);
  const batchableShare = clampUnit(line.batchableShare);

  const currentModel = getModelPricing(line.modelId, catalog);
  if (!currentModel) {
    throw new Error(`Unknown modelId in workload line "${line.id}": ${line.modelId}`);
  }

  const totalInputM =
    (line.requestsPerMonth * line.avgInputTokens) / TOKENS_PER_MILLION;
  const totalOutputM =
    (line.requestsPerMonth * line.avgOutputTokens) / TOKENS_PER_MILLION;

  const isCurrentDeepSeek = Boolean(currentModel.offPeakRates);
  const currentTier = getModelTierForTask(currentModel.id, line.taskType, tiers);
  const notes: string[] = [];

  if (
    line.qualityRequirement === "must_stay_frontier" &&
    currentTier !== undefined &&
    currentTier !== "frontier"
  ) {
    notes.push(
      `Your current model (${currentModel.displayName}) is classified as ${currentTier} tier, below must_stay_frontier. No downgrade to a lower tier is recommended; qualified frontier options are listed for comparison.`,
    );
  }

  // Build candidate comparisons (uncached list price) for downgrade & top-3 table.
  // DeepSeek target uses peak prices when switching in; same-model uses off-peak for both.
  const qualifiedCandidates: ModelComparisonOption[] = [];
  for (const candidate of catalog) {
    const tier = getModelTierForTask(candidate.id, line.taskType, tiers);
    if (!tier || !meetsQualityRequirement(tier, line.qualityRequirement)) {
      continue;
    }
    const isSame = candidate.id === currentModel.id;
    const role: DeepSeekPriceRole = isSame ? "same" : "target";
    const rates = resolveEffectiveRates(candidate, line.avgInputTokens, role);
    const monthlyListCostUsd = calculateUncachedCost(
      rates,
      totalInputM,
      totalOutputM,
    );
    qualifiedCandidates.push({
      modelId: candidate.id,
      displayName: candidate.displayName,
      providerLabel: candidate.providerLabel,
      tier,
      monthlyListCostUsd,
      usedLongContextTier: rates.usedLongContextTier,
      usedOffPeakRates: rates.usedOffPeakRates,
    });
  }

  qualifiedCandidates.sort((a, b) => a.monthlyListCostUsd - b.monthlyListCostUsd);
  const topThreeOptions = qualifiedCandidates.slice(0, 3);

  // Determine cheapest qualified downgrade target
  const cheapestQualifiedOption = qualifiedCandidates[0];
  const downgradeCandidateModel = cheapestQualifiedOption
    ? getModelPricing(cheapestQualifiedOption.modelId, catalog)
    : undefined;

  // Determine baseline DeepSeek role tentatively ("current" if switching away, "same" if staying)
  const baselineAsCurrentRates = resolveEffectiveRates(
    currentModel,
    line.avgInputTokens,
    "current",
  );
  const baselineCostSwitchingAway = calculateUncachedCost(
    baselineAsCurrentRates,
    totalInputM,
    totalOutputM,
  );

  // Candidate A: Downgrade
  let downgradeCost = baselineCostSwitchingAway;
  let downgradeSaving = 0;
  if (downgradeCandidateModel && downgradeCandidateModel.id !== currentModel.id) {
    const targetRates = resolveEffectiveRates(
      downgradeCandidateModel,
      line.avgInputTokens,
      "target",
    );
    downgradeCost = calculateUncachedCost(targetRates, totalInputM, totalOutputM);
    downgradeSaving = Math.max(0, baselineCostSwitchingAway - downgradeCost);
  }

  // Candidate B: Routing (easy share -> cheapest small model, hard share -> stay on current)
  const easyShare = getRoutingEasyShare(line.taskType, line.qualityRequirement);
  let routedEasyModel: ModelPricing | undefined;
  let routingSaving = 0;

  if (easyShare > 0) {
    let bestSmallCost = Number.POSITIVE_INFINITY;
    for (const candidate of catalog) {
      if (candidate.id === currentModel.id) continue;
      const tier = getModelTierForTask(candidate.id, line.taskType, tiers);
      if (tier !== "small") continue;
      const smallRates = resolveEffectiveRates(
        candidate,
        line.avgInputTokens,
        "target",
      );
      const fullSmallCost = calculateUncachedCost(
        smallRates,
        totalInputM,
        totalOutputM,
      );
      if (fullSmallCost < bestSmallCost) {
        bestSmallCost = fullSmallCost;
        routedEasyModel = candidate;
      }
    }

    if (routedEasyModel) {
      const candidateRoutingCost =
        (1 - easyShare) * baselineCostSwitchingAway +
        easyShare * bestSmallCost;
      if (candidateRoutingCost < baselineCostSwitchingAway) {
        routingSaving = baselineCostSwitchingAway - candidateRoutingCost;
      } else {
        routedEasyModel = undefined;
      }
    }
  }

  // Pick at most ONE of downgrade or routing (never both on the same line)
  let selectedLever: SelectedPrimaryLever = "none";
  let appliedDowngradeSaving = 0;
  let appliedRoutingSaving = 0;
  let slices: TrafficSlice[];
  let targetModel: ModelPricing = currentModel;
  let chosenEasyModel: ModelPricing | undefined;
  let chosenEasyShare = 0;
  let isOptionalFrontierRoutingTradeoff = false;

  if (downgradeSaving > 0 && downgradeSaving >= routingSaving && downgradeCandidateModel) {
    selectedLever = "downgrade";
    appliedDowngradeSaving = downgradeSaving;
    targetModel = downgradeCandidateModel;
    slices = [{ model: downgradeCandidateModel, share: 1, deepSeekRole: "target" }];
  } else if (routingSaving > 0 && routedEasyModel) {
    selectedLever = "routing";
    appliedRoutingSaving = routingSaving;
    chosenEasyModel = routedEasyModel;
    chosenEasyShare = easyShare;
    isOptionalFrontierRoutingTradeoff =
      line.qualityRequirement === "must_stay_frontier";
    slices = [
      {
        model: currentModel,
        share: 1 - easyShare,
        deepSeekRole: "same",
      },
      {
        model: routedEasyModel,
        share: easyShare,
        deepSeekRole: "target",
      },
    ];
  } else {
    selectedLever = "none";
    slices = [{ model: currentModel, share: 1, deepSeekRole: "same" }];
  }

  // Compute final baseline cost (same-model uses one off-peak price set for both)
  const baselineDeepSeekRole: DeepSeekPriceRole =
    selectedLever === "downgrade" ? "current" : "same";
  const baselineRates = resolveEffectiveRates(
    currentModel,
    line.avgInputTokens,
    baselineDeepSeekRole,
  );
  const currentMonthlyUsd = calculateUncachedCost(
    baselineRates,
    totalInputM,
    totalOutputM,
  );

  if (isCurrentDeepSeek && selectedLever !== "downgrade") {
    notes.push(
      "DeepSeek off-peak pricing is used for both baseline and optimised (Mon-Fri peak hours 01:00-04:00 and 06:00-10:00 UTC excl. Chinese public holidays): spend may be understated for peak-hour traffic.",
    );
  } else if (isCurrentDeepSeek && selectedLever === "downgrade") {
    notes.push(
      "DeepSeek off-peak pricing is used for the baseline so savings from leaving DeepSeek are not overstated.",
    );
  }
  if (
    targetModel.offPeakRates &&
    selectedLever === "downgrade"
  ) {
    notes.push(
      "DeepSeek peak pricing (Mon-Fri) is used for the recommended target so savings are not overstated.",
    );
  }
  if (
    chosenEasyModel?.offPeakRates &&
    selectedLever === "routing"
  ) {
    notes.push(
      "DeepSeek peak pricing (Mon-Fri) is used for the routed easy-request target so savings are not overstated.",
    );
  }

  // Step 1 cost after primary lever
  const costAfterPrimary =
    currentMonthlyUsd - appliedDowngradeSaving - appliedRoutingSaving;

  // Step 2: Prompt caching (on the selected target slice(s), never the replaced model)
  let costAfterCaching = 0;
  let costAfterBatch = 0;
  for (const slice of slices) {
    const sliceInputM = totalInputM * slice.share;
    const sliceOutputM = totalOutputM * slice.share;
    const sliceRates = resolveEffectiveRates(
      slice.model,
      line.avgInputTokens,
      slice.deepSeekRole,
    );
    const sliceUncached = calculateUncachedCost(
      sliceRates,
      sliceInputM,
      sliceOutputM,
    );
    const cacheResult = calculatePostCacheCost(
      sliceRates,
      line.avgInputTokens,
      sliceInputM,
      sliceOutputM,
      repeatedPrefixShare,
      cacheHitRate,
    );
    costAfterCaching += cacheResult.costUsd;

    const batchCost = calculatePostBatchCost(
      slice.model,
      sliceRates,
      sliceUncached,
      cacheResult.costUsd,
      batchableShare,
      repeatedPrefixShare,
      cacheHitRate,
      sliceInputM,
      sliceOutputM,
    );
    costAfterBatch += batchCost;
  }

  const appliedCachingSaving = roundMoney(
    Math.max(0, costAfterPrimary - costAfterCaching),
  );
  const appliedBatchSaving = roundMoney(
    Math.max(0, costAfterCaching - costAfterBatch),
  );

  // Hard invariant: never recommend a setup costing more than baseline
  const totalLeverSavingsUsd = roundMoney(
    appliedDowngradeSaving +
      appliedRoutingSaving +
      appliedCachingSaving +
      appliedBatchSaving,
  );
  const optimisedMonthlyUsd = roundMoney(
    Math.max(0, currentMonthlyUsd - totalLeverSavingsUsd),
  );
  const annualSavingsUsd = roundMoney(totalLeverSavingsUsd * 12);

  // Separate: Meterline flat 20% committed capacity discount on top
  const meterlineCommitmentDiscountUsd = roundMoney(
    optimisedMonthlyUsd * METERLINE_COMMITMENT_DISCOUNT_RATIO,
  );
  const postMeterlineMonthlyUsd = roundMoney(
    optimisedMonthlyUsd - meterlineCommitmentDiscountUsd,
  );

  const reason = buildReason({
    selectedLever,
    currentModel,
    targetModel,
    chosenEasyModel,
    chosenEasyShare,
    isOptionalFrontierRoutingTradeoff,
    appliedCachingSaving,
    appliedBatchSaving,
    totalLeverSavingsUsd,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
  });

  return {
    lineId: line.id,
    label: line.label,
    currentModelId: currentModel.id,
    currentModelName: currentModel.displayName,
    currentMonthlyUsd: roundMoney(currentMonthlyUsd),
    selectedLever,
    isOptionalFrontierRoutingTradeoff,
    targetModelId: targetModel.id,
    targetModelName: targetModel.displayName,
    routedEasyModelId: chosenEasyModel?.id,
    routedEasyModelName: chosenEasyModel?.displayName,
    routedEasyShare: chosenEasyShare,
    savings: {
      downgradeUsd: roundMoney(appliedDowngradeSaving),
      routingUsd: roundMoney(appliedRoutingSaving),
      cachingUsd: appliedCachingSaving,
      batchUsd: appliedBatchSaving,
    },
    totalLeverSavingsUsd,
    optimisedMonthlyUsd,
    annualSavingsUsd,
    meterlineCommitmentDiscountUsd,
    postMeterlineMonthlyUsd,
    reason,
    notes,
    topThreeOptions,
  };
}

function buildReason(params: {
  selectedLever: SelectedPrimaryLever;
  currentModel: ModelPricing;
  targetModel: ModelPricing;
  chosenEasyModel?: ModelPricing;
  chosenEasyShare: number;
  isOptionalFrontierRoutingTradeoff: boolean;
  appliedCachingSaving: number;
  appliedBatchSaving: number;
  totalLeverSavingsUsd: number;
  taskType: WorkloadLine["taskType"];
  qualityRequirement: WorkloadLine["qualityRequirement"];
}): string {
  const {
    selectedLever,
    currentModel,
    targetModel,
    chosenEasyModel,
    chosenEasyShare,
    isOptionalFrontierRoutingTradeoff,
    appliedCachingSaving,
    appliedBatchSaving,
    totalLeverSavingsUsd,
    taskType,
    qualityRequirement,
  } = params;

  const extras: string[] = [];
  if (appliedCachingSaving > 0) extras.push("prompt caching");
  if (appliedBatchSaving > 0) extras.push("batch pricing");
  const extrasText =
    extras.length > 0 ? ` Plus ${extras.join(" and ")} on the target setup.` : "";

  const requirementPhrase =
    qualityRequirement === "must_stay_frontier"
      ? "your 'must stay frontier' requirement"
      : qualityRequirement === "good_enough_is_fine"
        ? "your 'good enough' requirement"
        : "your 'cheapest that works' requirement";

  if (selectedLever === "downgrade") {
    return `Switch from ${currentModel.displayName} to ${targetModel.displayName}, the cheapest model that meets ${requirementPhrase} for ${taskType.replaceAll("_", " ")}.${extrasText}`;
  }

  if (selectedLever === "routing" && chosenEasyModel) {
    const pct = Math.round(chosenEasyShare * 100);
    const prefix = isOptionalFrontierRoutingTradeoff
      ? "Optional trade-off: "
      : "";
    return `${prefix}keep ${currentModel.displayName} for hard requests and route ${pct}% easy ${taskType.replaceAll("_", " ")} requests to ${chosenEasyModel.displayName}.${extrasText}`;
  }

  if (totalLeverSavingsUsd > 0) {
    return `Stay on ${currentModel.displayName} and apply ${extras.join(" and ")}.`;
  }

  return `${currentModel.displayName} is already the lowest-cost verified option for this setup.`;
}

export function analyzeWorkload(
  workload: Workload,
  options: EngineOptions = {},
): WorkloadOptimizationResult {
  const cacheHitRate = clampUnit(
    options.cacheHitRate ?? DEFAULT_CACHE_HIT_RATE,
  );
  const lines = workload.lines.map((line) =>
    analyzeWorkloadLine(line, options),
  );

  let currentMonthlyUsd = 0;
  let optimisedMonthlyUsd = 0;
  let downgradeUsd = 0;
  let routingUsd = 0;
  let cachingUsd = 0;
  let batchUsd = 0;

  for (const line of lines) {
    currentMonthlyUsd += line.currentMonthlyUsd;
    optimisedMonthlyUsd += line.optimisedMonthlyUsd;
    downgradeUsd += line.savings.downgradeUsd;
    routingUsd += line.savings.routingUsd;
    cachingUsd += line.savings.cachingUsd;
    batchUsd += line.savings.batchUsd;
  }

  const totalLeverSavingsUsd = roundMoney(
    downgradeUsd + routingUsd + cachingUsd + batchUsd,
  );
  const annualSavingsUsd = roundMoney(totalLeverSavingsUsd * 12);
  const meterlineCommitmentDiscountUsd = roundMoney(
    optimisedMonthlyUsd * METERLINE_COMMITMENT_DISCOUNT_RATIO,
  );
  const postMeterlineMonthlyUsd = roundMoney(
    optimisedMonthlyUsd - meterlineCommitmentDiscountUsd,
  );

  return {
    lines,
    currentMonthlyUsd: roundMoney(currentMonthlyUsd),
    optimisedMonthlyUsd: roundMoney(optimisedMonthlyUsd),
    totalLeverSavingsUsd,
    annualSavingsUsd,
    savingsByLever: {
      downgradeUsd: roundMoney(downgradeUsd),
      routingUsd: roundMoney(routingUsd),
      cachingUsd: roundMoney(cachingUsd),
      batchUsd: roundMoney(batchUsd),
    },
    meterlineCommitmentDiscountUsd,
    postMeterlineMonthlyUsd,
    assumptions: {
      cacheHitRate,
      meterlineDiscountRatio: METERLINE_COMMITMENT_DISCOUNT_RATIO,
      hoursPerMonth: HOURS_PER_MONTH,
    },
  };
}
