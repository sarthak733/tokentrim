import { describe, expect, it } from "vitest";
import { APP_CONFIG } from "@/lib/config";
import { getEngineStatus } from "@/lib/engine";
import { workloadLineSchema } from "@/lib/schema";

describe("project setup smoke test", () => {
  it("exports product display name from single config constant", () => {
    expect(APP_CONFIG.name).toBe("TokenTrim");
    expect(APP_CONFIG.slug).toBe("tokentrim");
  });

  it("keeps cost engine deterministic-only placeholder", () => {
    expect(getEngineStatus()).toEqual({
      implemented: false,
      deterministicOnly: true,
    });
  });

  it("validates a minimal workload line schema", () => {
    const parsed = workloadLineSchema.safeParse({
      id: "line-1",
      label: "Support chat",
      provider: "openai",
      modelId: "example-model",
      requestsPerMonth: 1000,
      avgInputTokens: 500,
      avgOutputTokens: 200,
      taskType: "chat",
      qualityRequirement: "good_enough_is_fine",
      repeatedPrefixShare: 0.4,
      batchableShare: 0,
    });
    expect(parsed.success).toBe(true);
  });
});
