import { describe, expect, it } from "vitest";
import {
  DEFAULT_CACHE_HIT_RATE,
  analyzeWorkload,
  analyzeWorkloadLine,
} from "@/lib/engine";
import { MODEL_PRICING, getModelPricing } from "@/lib/pricing";
import type { WorkloadLine } from "@/lib/schema";
import { MODEL_TIERS, getTierEntry } from "@/lib/tiers";

function pickModels(ids: string[]) {
  return ids.map((id) => {
    const model = getModelPricing(id);
    if (!model) throw new Error(`Missing model ${id}`);
    return model;
  });
}

function pickTiers(ids: string[]) {
  return ids.map((id) => {
    const entry = getTierEntry(id);
    if (!entry) throw new Error(`Missing tier entry ${id}`);
    return entry;
  });
}

describe("deterministic cost engine", () => {
  it("proves no double-counting across downgrade, caching (with 5m write), and stackable batch", () => {
    const subsetIds = ["gpt-6.3-astra", "claude-sonnet-5-6", "gpt-6-luna"];
    const line: WorkloadLine = {
      id: "line-1",
      label: "Code assistant",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 100_000,
      avgInputTokens: 4_000,
      avgOutputTokens: 1_000,
      taskType: "code_generation",
      qualityRequirement: "good_enough_is_fine",
      repeatedPrefixShare: 0.5,
      batchableShare: 0.4,
    };

    const result = analyzeWorkloadLine(line, {
      catalog: pickModels(subsetIds),
      tiers: pickTiers(subsetIds),
      cacheHitRate: 0.9,
    });

    // Baseline: 400M * $8 + 100M * $40 = $7,200.00
    expect(result.currentMonthlyUsd).toBeCloseTo(7200, 6);
    // Downgrade beats routing: never apply both
    expect(result.selectedLever).toBe("downgrade");
    expect(result.targetModelId).toBe("claude-sonnet-5-6");
    expect(result.savings.downgradeUsd).toBeCloseTo(5400, 6);
    expect(result.savings.routingUsd).toBe(0);
    // Caching computed on claude-sonnet-5-6 (NOT gpt-6.3-astra):
    // 200*2.00 + 180*0.10 + 20*2.50 + 100*10.00 = $1,468.00 -> saves $332.00
    expect(result.savings.cachingUsd).toBeCloseTo(332, 6);
    // Batch (Anthropic stacks 50%): 0.60*1468 + 0.40*1468*0.50 = $1,174.40 -> saves $293.60
    expect(result.savings.batchUsd).toBeCloseTo(293.6, 6);
    // Exact sum of levers equals total savings
    const sumOfLevers =
      result.savings.downgradeUsd +
      result.savings.routingUsd +
      result.savings.cachingUsd +
      result.savings.batchUsd;
    expect(sumOfLevers).toBeCloseTo(6025.6, 6);
    expect(result.totalLeverSavingsUsd).toBeCloseTo(sumOfLevers, 6);
    expect(result.optimisedMonthlyUsd).toBeCloseTo(1174.4, 6);
    // Meterline 20% commitment is separate
    expect(result.meterlineCommitmentDiscountUsd).toBeCloseTo(234.88, 6);
    expect(result.postMeterlineMonthlyUsd).toBeCloseTo(939.52, 6);
  });

  it("allows optional frontier routing on chat but disables it on code_generation and agentic_multi_step", () => {
    const subsetIds = ["gpt-6.3-astra", "gpt-6-luna"];
    const base: Omit<WorkloadLine, "taskType"> = {
      id: "line-frontier",
      label: "Frontier workload",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    const chatResult = analyzeWorkloadLine(
      { ...base, taskType: "chat" },
      { catalog: pickModels(subsetIds), tiers: pickTiers(subsetIds) },
    );
    // Baseline: 100*8 + 50*40 = $2,800.00
    // Routing (40% easy -> gpt-6-luna): 0.60*2800 + (40*0.10 + 20*0.50) = $1,694.00
    expect(chatResult.selectedLever).toBe("routing");
    expect(chatResult.isOptionalFrontierRoutingTradeoff).toBe(true);
    expect(chatResult.routedEasyModelId).toBe("gpt-6-luna");
    expect(chatResult.routedEasyShare).toBeCloseTo(0.4, 6);
    expect(chatResult.savings.downgradeUsd).toBe(0);
    expect(chatResult.savings.routingUsd).toBeCloseTo(1106, 6);
    expect(chatResult.optimisedMonthlyUsd).toBeCloseTo(1694, 6);
    expect(chatResult.reason).toContain("Optional trade-off:");

    const codeResult = analyzeWorkloadLine(
      { ...base, taskType: "code_generation" },
      { catalog: pickModels(subsetIds), tiers: pickTiers(subsetIds) },
    );
    expect(codeResult.selectedLever).toBe("none");
    expect(codeResult.savings.routingUsd).toBe(0);
    expect(codeResult.totalLeverSavingsUsd).toBe(0);

    const agenticResult = analyzeWorkloadLine(
      { ...base, taskType: "agentic_multi_step" },
      { catalog: pickModels(subsetIds), tiers: pickTiers(subsetIds) },
    );
    expect(agenticResult.selectedLever).toBe("none");
    expect(agenticResult.savings.routingUsd).toBe(0);
    expect(agenticResult.totalLeverSavingsUsd).toBe(0);
  });

  it("does not stack batch and caching on Mistral where stackability is unverified (TODO)", () => {
    const line: WorkloadLine = {
      id: "line-mistral",
      label: "Mistral Large agent",
      provider: "mistral",
      modelId: "mistral-large-4-0",
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 1_000,
      taskType: "agentic_multi_step",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0.8,
      batchableShare: 0.5,
    };

    const result = analyzeWorkloadLine(line);
    // Baseline: 200*0.70 + 100*2.10 = $350.00
    expect(result.currentMonthlyUsd).toBeCloseTo(350, 6);
    expect(result.selectedLever).toBe("none");
    // Caching: 40*0.70 + 144*0.07 + 16*0.70 + 100*2.10 = $259.28 -> saves $90.72
    expect(result.savings.cachingUsd).toBeCloseTo(90.72, 6);
    // Non-stacking batch on 50% share: min(batchOnly=$175, postCache=$259.28) = $175
    // Total = 0.50*259.28 + 0.50*175 = $217.14 -> batch saves $42.14 (NOT $64.82)
    expect(result.savings.batchUsd).toBeCloseTo(42.14, 6);
    expect(result.optimisedMonthlyUsd).toBeCloseTo(217.14, 6);
  });

  it("caps stacked batch+caching on Gemini 4 Hydrogen at 95% off base input", () => {
    const subsetIds = ["gemini-4-hydrogen"];
    const line: WorkloadLine = {
      id: "line-gemini",
      label: "Hydrogen batch",
      provider: "google",
      modelId: "gemini-4-hydrogen",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 1_000,
      taskType: "summarisation",
      qualityRequirement: "good_enough_is_fine",
      repeatedPrefixShare: 0.5,
      batchableShare: 1.0,
    };

    const result = analyzeWorkloadLine(line, {
      catalog: pickModels(subsetIds),
      tiers: pickTiers(subsetIds),
      cacheHitRate: 0.9,
    });

    // Baseline: 100*1.50 + 100*7.50 = $900.00
    expect(result.currentMonthlyUsd).toBeCloseTo(900, 6);
    // Post-cache: 50*1.50 + 45*0.075 + 5*1.50 + 100*7.50 = $835.875 -> saves $64.125
    expect(result.savings.cachingUsd).toBeCloseTo(64.125, 6);
    // Stacked batch (read floored at 0.05*$1.50 = $0.075):
    // 50*0.75 + 45*0.075 + 5*0.75 + 100*3.75 = $419.625 -> saves $416.25
    expect(result.savings.batchUsd).toBeCloseTo(416.25, 6);
    expect(result.optimisedMonthlyUsd).toBeCloseTo(419.625, 6);
  });

  it("treats every TODO lever as $0 savings", () => {
    const qwenResult = analyzeWorkloadLine(
      {
        id: "line-qwen",
        label: "Qwen small",
        provider: "hosted_open_weight",
        modelId: "Qwen/Qwen3.5-9B",
        requestsPerMonth: 100_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 500,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.8,
        batchableShare: 1.0,
      },
      {
        catalog: pickModels(["Qwen/Qwen3.5-9B"]),
        tiers: pickTiers(["Qwen/Qwen3.5-9B"]),
      },
    );
    expect(qwenResult.savings.cachingUsd).toBe(0);
    expect(qwenResult.savings.batchUsd).toBe(0);
    expect(qwenResult.totalLeverSavingsUsd).toBe(0);

    const kimiResult = analyzeWorkloadLine(
      {
        id: "line-kimi",
        label: "Kimi batch TODO",
        provider: "hosted_open_weight",
        modelId: "moonshotai/Kimi-K3.1-Pro",
        requestsPerMonth: 10_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 500,
        taskType: "code_generation",
        qualityRequirement: "good_enough_is_fine",
        repeatedPrefixShare: 0,
        batchableShare: 1.0,
      },
      {
        catalog: pickModels(["moonshotai/Kimi-K3.1-Pro"]),
        tiers: pickTiers(["moonshotai/Kimi-K3.1-Pro"]),
      },
    );
    expect(kimiResult.savings.batchUsd).toBe(0);

    const carbonResult = analyzeWorkloadLine(
      {
        id: "line-carbon",
        label: "Carbon batch TODO",
        provider: "google",
        modelId: "gemini-4-carbon",
        requestsPerMonth: 10_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 500,
        taskType: "code_generation",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0,
        batchableShare: 1.0,
      },
      {
        catalog: pickModels(["gemini-4-carbon"]),
        tiers: pickTiers(["gemini-4-carbon"]),
      },
    );
    expect(carbonResult.savings.batchUsd).toBe(0);
  });

  it("applies DeepSeek off-peak when leaving, peak when switching in, and single off-peak set when staying", () => {
    // Leaving DeepSeek: off-peak baseline ($0.66/$1.98) = $264 vs Mistral Large 4 ($0.70/$2.10) = $280
    // Must NOT recommend a switch that costs more than off-peak baseline.
    const leavingResult = analyzeWorkloadLine(
      {
        id: "line-ds-leave",
        label: "Leave DeepSeek",
        provider: "deepseek",
        modelId: "deepseek-v4-pro",
        requestsPerMonth: 100_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 1_000,
        taskType: "code_generation",
        qualityRequirement: "good_enough_is_fine",
        repeatedPrefixShare: 0,
        batchableShare: 0,
      },
      {
        catalog: pickModels(["deepseek-v4-pro", "mistral-large-4-0"]),
        tiers: pickTiers(["deepseek-v4-pro", "mistral-large-4-0"]),
      },
    );
    expect(leavingResult.currentMonthlyUsd).toBeCloseTo(264, 6);
    expect(leavingResult.selectedLever).toBe("none");
    expect(leavingResult.savings.downgradeUsd).toBe(0);

    // Switching INTO DeepSeek: peak target ($1.32/$3.96) = $528 vs Astra ($8/$40) = $4,800
    const enteringResult = analyzeWorkloadLine(
      {
        id: "line-ds-enter",
        label: "Enter DeepSeek",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 100_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 1_000,
        taskType: "code_generation",
        qualityRequirement: "good_enough_is_fine",
        repeatedPrefixShare: 0,
        batchableShare: 0,
      },
      {
        catalog: pickModels(["gpt-6.3-astra", "deepseek-v4-pro"]),
        tiers: pickTiers(["gpt-6.3-astra", "deepseek-v4-pro"]),
      },
    );
    expect(enteringResult.currentMonthlyUsd).toBeCloseTo(4800, 6);
    expect(enteringResult.targetModelId).toBe("deepseek-v4-pro");
    expect(enteringResult.savings.downgradeUsd).toBeCloseTo(4272, 6);

    // Staying on same DeepSeek model: off-peak for BOTH baseline and optimised
    const sameResult = analyzeWorkloadLine(
      {
        id: "line-ds-same",
        label: "Stay on DeepSeek",
        provider: "deepseek",
        modelId: "deepseek-v4-pro",
        requestsPerMonth: 100_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 1_000,
        taskType: "code_generation",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0.5,
        batchableShare: 0,
      },
      {
        catalog: pickModels(["deepseek-v4-pro"]),
        tiers: pickTiers(["deepseek-v4-pro"]),
      },
    );
    // Baseline: 100*0.66 + 100*1.98 = $264.00
    // Post-cache: 50*0.66 + 45*0.022 + 5*0.66 + 100*1.98 = $235.29 -> saves $28.71
    expect(sameResult.currentMonthlyUsd).toBeCloseTo(264, 6);
    expect(sameResult.savings.cachingUsd).toBeCloseTo(28.71, 6);
    expect(sameResult.optimisedMonthlyUsd).toBeCloseTo(235.29, 6);
    expect(sameResult.notes.join(" ")).toContain(
      "spend may be understated for peak-hour traffic",
    );
  });

  it("applies long-context pricing thresholds for OpenAI (>272K) and Haiku 5.5 (>100K)", () => {
    const astraLong = analyzeWorkloadLine(
      {
        id: "line-astra-long",
        label: "Long Astra",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 10,
        avgInputTokens: 300_000,
        avgOutputTokens: 10_000,
        taskType: "rag_qa",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0,
        batchableShare: 0,
      },
      {
        catalog: pickModels(["gpt-6.3-astra"]),
        tiers: pickTiers(["gpt-6.3-astra"]),
      },
    );
    // 3M * $16 + 0.1M * $60 = $54.00
    expect(astraLong.currentMonthlyUsd).toBeCloseTo(54, 6);

    const haikuLong = analyzeWorkloadLine(
      {
        id: "line-haiku-long",
        label: "Long Haiku",
        provider: "anthropic",
        modelId: "claude-haiku-5-5",
        requestsPerMonth: 100,
        avgInputTokens: 120_000,
        avgOutputTokens: 1_000,
        taskType: "rag_qa",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0,
        batchableShare: 0,
      },
      {
        catalog: pickModels(["claude-haiku-5-5"]),
        tiers: pickTiers(["claude-haiku-5-5"]),
      },
    );
    // 12M * $0.50 + 0.1M * $2.50 = $6.25
    expect(haikuLong.currentMonthlyUsd).toBeCloseTo(6.25, 6);
  });

  it("never recommends negative-net caching or changes that increase cost", () => {
    const writeOnly = analyzeWorkloadLine(
      {
        id: "line-neg-cache",
        label: "Write-only cache",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 1_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 500,
        taskType: "code_generation",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0.5,
        batchableShare: 0,
      },
      {
        catalog: pickModels(["gpt-6.3-astra"]),
        tiers: pickTiers(["gpt-6.3-astra"]),
        cacheHitRate: 0, // 100% cache writes at 1.25x base input
      },
    );
    expect(writeOnly.savings.cachingUsd).toBe(0);
    expect(writeOnly.optimisedMonthlyUsd).toBeCloseTo(
      writeOnly.currentMonthlyUsd,
      6,
    );

    const alreadyOptimal = analyzeWorkloadLine({
      id: "line-optimal",
      label: "Already cheapest",
      provider: "mistral",
      modelId: "ministral-3b-2512",
      requestsPerMonth: 10_000,
      avgInputTokens: 500,
      avgOutputTokens: 500,
      taskType: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0,
      batchableShare: 0,
    });
    expect(alreadyOptimal.selectedLever).toBe("none");
    expect(alreadyOptimal.totalLeverSavingsUsd).toBe(0);
  });

  it("handles must_stay_frontier when current model is now mid without downgrading lower", () => {
    // Mistral Large 4 (mid, $0.70/$2.10) on code_generation with must_stay_frontier:
    // - Must NOT downgrade to Mistral Small 4 (mid) or Ministral 3 3B (small).
    // - Routing is disabled for code_generation on must_stay_frontier.
    // - topThreeOptions contains ONLY frontier models.
    const mistralCode = analyzeWorkloadLine({
      id: "line-mistral-frontier-check",
      label: "Mistral Large 4 code",
      provider: "mistral",
      modelId: "mistral-large-4-0",
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 1_000,
      taskType: "code_generation",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0,
      batchableShare: 0,
    });
    expect(mistralCode.selectedLever).toBe("none");
    expect(mistralCode.savings.downgradeUsd).toBe(0);
    expect(mistralCode.savings.routingUsd).toBe(0);
    expect(mistralCode.optimisedMonthlyUsd).toBeCloseTo(
      mistralCode.currentMonthlyUsd,
      6,
    );
    expect(mistralCode.topThreeOptions.length).toBeGreaterThan(0);
    expect(
      mistralCode.topThreeOptions.every((opt) => opt.tier === "frontier"),
    ).toBe(true);
    expect(mistralCode.notes.join(" ")).toContain("classified as small tier");

    // DeepSeek-V4-Pro (mid) on agentic_multi_step with must_stay_frontier:
    // Off-peak baseline ($0.66/$1.98 = $264) is cheaper than frontier models,
    // so engine stays on DeepSeek-V4-Pro, never downgrades lower, and lists frontier options.
    const deepSeekAgentic = analyzeWorkloadLine({
      id: "line-ds-frontier-check",
      label: "DeepSeek V4 Pro agentic",
      provider: "deepseek",
      modelId: "deepseek-v4-pro",
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 1_000,
      taskType: "agentic_multi_step",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0,
      batchableShare: 0,
    });
    expect(deepSeekAgentic.selectedLever).toBe("none");
    expect(deepSeekAgentic.savings.downgradeUsd).toBe(0);
    expect(deepSeekAgentic.savings.routingUsd).toBe(0);
    expect(
      deepSeekAgentic.topThreeOptions.every((opt) => opt.tier === "frontier"),
    ).toBe(true);
    expect(deepSeekAgentic.notes.join(" ")).toContain("classified as mid tier");

    // Verify updated tier placements directly
    expect(getTierEntry("deepseek-v4-pro")?.tiersByTask.code_generation).toBe("mid");
    expect(getTierEntry("deepseek-flash")?.tiersByTask.agentic_multi_step).toBe("mid");
    expect(getTierEntry("moonshotai/Kimi-K3.1-Pro")?.tiersByTask.chat).toBe("mid");
    expect(getTierEntry("zai-org/GLM-5.3")?.tiersByTask.code_generation).toBe("mid");
    expect(getTierEntry("zai-org/GLM-5.3")?.tiersByTask.agentic_multi_step).toBe("mid");
    expect(getTierEntry("mistral-large-4-0")?.tiersByTask.code_generation).toBe("small");
    expect(getTierEntry("mistral-small-4-0-26-03")?.tiersByTask.code_generation).toBe("small");
  });

  it("keeps catalog and tier entries in sync and reports Meterline discount separately", () => {
    expect(MODEL_PRICING.length).toBe(MODEL_TIERS.length);
    for (const model of MODEL_PRICING) {
      expect(getTierEntry(model.id)).toBeDefined();
    }

    const workload = analyzeWorkload({
      lines: [
        {
          id: "w-1",
          label: "Support chat",
          provider: "openai",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 10_000,
          avgInputTokens: 2_000,
          avgOutputTokens: 500,
          taskType: "chat",
          qualityRequirement: "good_enough_is_fine",
          repeatedPrefixShare: 0.4,
          batchableShare: 0.2,
        },
        {
          id: "w-2",
          label: "Nightly tags",
          provider: "anthropic",
          modelId: "claude-opus-5-6",
          requestsPerMonth: 50_000,
          avgInputTokens: 1_000,
          avgOutputTokens: 200,
          taskType: "classification_extraction",
          qualityRequirement: "cheapest_that_works",
          repeatedPrefixShare: 0.5,
          batchableShare: 1.0,
        },
      ],
    });

    expect(workload.assumptions.cacheHitRate).toBe(DEFAULT_CACHE_HIT_RATE);
    expect(workload.assumptions.meterlineDiscountRatio).toBe(0.2);
    expect(workload.optimisedMonthlyUsd).toBeLessThanOrEqual(
      workload.currentMonthlyUsd,
    );
    expect(workload.totalLeverSavingsUsd).toBeCloseTo(
      workload.currentMonthlyUsd - workload.optimisedMonthlyUsd,
      6,
    );
    expect(workload.postMeterlineMonthlyUsd).toBeCloseTo(
      workload.optimisedMonthlyUsd * 0.8,
      6,
    );
    for (const line of workload.lines) {
      expect(
        line.savings.downgradeUsd > 0 && line.savings.routingUsd > 0,
      ).toBe(false);
    }
  });
});
