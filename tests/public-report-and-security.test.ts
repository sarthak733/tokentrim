import { describe, expect, it } from "vitest";
import { analyzeWorkload } from "@/lib/engine";
import { anonymizeForPublicReport } from "@/lib/public-report";
import type { Workload } from "@/lib/schema";
import { getClientIp, hashSubject } from "@/lib/server/security";

describe("public report anonymization", () => {
  it("strips user-written labels and replaces them with Workload 1, Workload 2", () => {
    const secretCompany = "AcmeConfidential";
    const workload: Workload = {
      lines: [
        {
          id: "custom-id-1",
          label: `${secretCompany} Support Bot`,
          provider: "openai",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 40_000,
          avgInputTokens: 3_000,
          avgOutputTokens: 600,
          taskType: "chat",
          qualityRequirement: "good_enough_is_fine",
          repeatedPrefixShare: 0.5,
          batchableShare: 0,
        },
        {
          id: "custom-id-2",
          label: `${secretCompany} Nightly Classifier`,
          provider: "anthropic",
          modelId: "claude-opus-5-6",
          requestsPerMonth: 200_000,
          avgInputTokens: 800,
          avgOutputTokens: 120,
          taskType: "classification_extraction",
          qualityRequirement: "cheapest_that_works",
          repeatedPrefixShare: 0.4,
          batchableShare: 1,
        },
      ],
    };

    const result = analyzeWorkload(workload);
    const publicData = anonymizeForPublicReport(workload, result);

    expect(publicData.workload.lines.map((l) => l.label)).toEqual([
      "Workload 1",
      "Workload 2",
    ]);
    expect(publicData.result.lines.map((l) => l.label)).toEqual([
      "Workload 1",
      "Workload 2",
    ]);
    expect(publicData.workload.lines.map((l) => l.id)).toEqual([
      "workload-1",
      "workload-2",
    ]);

    const serialized = JSON.stringify(publicData);
    expect(serialized).not.toContain(secretCompany);
    expect(serialized).not.toContain("Support Bot");
    expect(serialized).not.toContain("Nightly Classifier");
    expect(serialized).not.toContain("custom-id-1");
  });
});

describe("rate limiting identity & hashing", () => {
  it("prefers x-vercel-forwarded-for and ignores spoofed x-forwarded-for on Vercel", () => {
    const headers = new Headers({
      "x-vercel-forwarded-for": "203.0.113.10",
      "x-forwarded-for": "198.51.100.99",
    });

    expect(getClientIp(headers, { isVercel: true })).toBe("203.0.113.10");

    const withoutVercelHeader = new Headers({
      "x-forwarded-for": "198.51.100.99",
    });
    expect(getClientIp(withoutVercelHeader, { isVercel: true })).toBe("unknown");
    expect(getClientIp(withoutVercelHeader, { isVercel: false })).toBe(
      "198.51.100.99",
    );
  });

  it("domain-separates IP and email hashes and normalizes emails", () => {
    const salt = "test-salt-123";
    const emailLower = hashSubject("email", "alice@example.com", salt);
    const emailUpper = hashSubject("email", "  Alice@Example.COM ", salt);
    const ipSameText = hashSubject("ip", "alice@example.com", salt);

    expect(emailLower).toBe(emailUpper);
    expect(emailLower).not.toBe(ipSameText);
    expect(emailLower).not.toContain("alice@example.com");
  });
});
