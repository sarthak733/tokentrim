import { describe, expect, it } from "vitest";
import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  buildPublicReportMetadata,
  buildPublicReportOgSummary,
  normalizeSiteUrl,
} from "@/lib/public-report-og";
import { isValidPublicReportId } from "@/lib/server/public-report-loader";

describe("normalizeSiteUrl", () => {
  it("strips trailing slashes from valid https/http URLs", () => {
    expect(normalizeSiteUrl("https://tokentrim.example.com/")).toBe(
      "https://tokentrim.example.com",
    );
    expect(normalizeSiteUrl("  https://tokentrim.example.com///  ")).toBe(
      "https://tokentrim.example.com",
    );
    expect(normalizeSiteUrl("http://localhost:3000/")).toBe(
      "http://localhost:3000",
    );
  });

  it("falls back to localhost for missing, malformed, or non-http(s) URLs", () => {
    expect(normalizeSiteUrl(undefined)).toBe("http://localhost:3000");
    expect(normalizeSiteUrl("")).toBe("http://localhost:3000");
    expect(normalizeSiteUrl("not-a-url")).toBe("http://localhost:3000");
    expect(normalizeSiteUrl("javascript:alert(1)")).toBe(
      "http://localhost:3000",
    );
  });
});

describe("buildPublicReportOgSummary", () => {
  it("shows TokenTrim savings figure when monthly lever savings are $50 or more", () => {
    const summary = buildPublicReportOgSummary({
      currentMonthlyUsd: 3200,
      optimisedMonthlyUsd: 2160,
      totalLeverSavingsUsd: 1040,
      annualSavingsUsd: 12480,
    });

    expect(summary.tier).toBe("meaningful");
    expect(summary.headline).toBe("$12,480/yr");
    expect(summary.subtext).toContain("$1,040/mo");
    expect(summary.caption).toContain("$3,200/mo");
    expect(summary.caption).toContain("$2,160/mo");
    expect(summary.metaTitle).toContain("TokenTrim");
    expect(summary.metaTitle).toContain("$12,480/yr");
    expect(summary.imageAlt).toContain("TokenTrim");
    expect(summary.imageAlt).toContain("$12,480/yr");
  });

  it("shows an honest small-savings message when monthly savings are between $1 and $50", () => {
    const summary = buildPublicReportOgSummary({
      currentMonthlyUsd: 120,
      optimisedMonthlyUsd: 95.5,
      totalLeverSavingsUsd: 24.5,
      annualSavingsUsd: 294,
    });

    expect(summary.tier).toBe("low");
    expect(summary.headline).toBe("Small savings found");
    expect(summary.headline).not.toContain("$");
    expect(summary.subtext).toContain("$24.50/mo");
    expect(summary.subtext).toContain("$294/yr");
    expect(summary.metaDescription.toLowerCase()).toContain(
      "small in dollar terms",
    );
    expect(summary.metaTitle.toLowerCase()).not.toContain("save ");
  });

  it("shows Already efficient for zero, near-zero, negative, or NaN savings", () => {
    for (const bad of [0, 0.42, -50, Number.NaN]) {
      const summary = buildPublicReportOgSummary({
        currentMonthlyUsd: 500,
        optimisedMonthlyUsd: 500,
        totalLeverSavingsUsd: bad,
        annualSavingsUsd: bad * 12,
      });

      expect(summary.tier).toBe("zero");
      expect(summary.headline).toBe("Already efficient");
      expect(summary.subtext).toContain("No meaningful lever savings found");
      expect(summary.footnote).toContain("We don't invent savings");
      expect(summary.metaTitle).not.toContain("$");
    }
  });

  it("handles unknown report (null) with an honest unavailable message", () => {
    const summary = buildPublicReportOgSummary(null);

    expect(summary.tier).toBe("not_found");
    expect(summary.headline).toBe("Report not found");
    expect(summary.metaTitle).toBe("Report not found — TokenTrim");
    expect(summary.metaDescription).toContain("could not be found");
    expect(summary.imageAlt).toBe("TokenTrim — Report not found");
  });

  it("never leaks unexpected PII or custom workload labels passed on the object", () => {
    const leaky = {
      currentMonthlyUsd: 2000,
      optimisedMonthlyUsd: 1000,
      totalLeverSavingsUsd: 1000,
      annualSavingsUsd: 12000,
      email: "founder@secretacme.io",
      company: "SecretAcme Corp",
      label: "Internal Billing Bot",
    };

    const summary = buildPublicReportOgSummary(leaky);
    const meta = buildPublicReportMetadata({
      id: "abc12345",
      siteUrl: "https://tokentrim.app",
      result: leaky,
    });
    const serialized = JSON.stringify({ summary, meta });

    expect(serialized).not.toContain("founder@secretacme.io");
    expect(serialized).not.toContain("SecretAcme");
    expect(serialized).not.toContain("Internal Billing Bot");
  });
});

describe("buildPublicReportMetadata", () => {
  it("builds openGraph and twitter summary_large_image metadata with absolute URLs", () => {
    const meta = buildPublicReportMetadata({
      id: "Abc123_xy9",
      siteUrl: "https://tokentrim.example.com/",
      result: {
        currentMonthlyUsd: 4000,
        optimisedMonthlyUsd: 2500,
        totalLeverSavingsUsd: 1500,
        annualSavingsUsd: 18000,
      },
    });

    const expectedPageUrl = "https://tokentrim.example.com/r/Abc123_xy9";
    const expectedOgUrl =
      "https://tokentrim.example.com/r/Abc123_xy9/opengraph-image";

    expect(meta.metadataBase?.toString()).toBe(
      "https://tokentrim.example.com/",
    );
    expect(meta.openGraph?.url).toBe(expectedPageUrl);
    expect(meta.openGraph?.siteName).toBe("TokenTrim");
    expect(meta.openGraph?.images).toEqual([
      {
        url: expectedOgUrl,
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
        alt: "TokenTrim — Estimated annual savings: $18,000/yr",
        type: OG_IMAGE_CONTENT_TYPE,
      },
    ]);

    expect(meta.twitter).toMatchObject({
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
      images: [
        {
          url: expectedOgUrl,
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
          alt: "TokenTrim — Estimated annual savings: $18,000/yr",
          type: OG_IMAGE_CONTENT_TYPE,
        },
      ],
    });
    expect(meta.robots).toBeUndefined();
  });

  it("handles unknown id metadata safely with noindex and URL-encoded paths", () => {
    const meta = buildPublicReportMetadata({
      id: "bad id/123",
      siteUrl: "https://tokentrim.example.com",
      result: null,
    });

    expect(meta.title).toBe("Report not found — TokenTrim");
    expect(meta.robots).toEqual({ index: false, follow: false });
    expect(meta.openGraph?.url).toBe(
      "https://tokentrim.example.com/r/bad%20id%2F123",
    );
    expect(meta.twitter).toMatchObject({
      card: "summary_large_image",
      images: [
        {
          url: "https://tokentrim.example.com/r/bad%20id%2F123/opengraph-image",
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
          type: OG_IMAGE_CONTENT_TYPE,
        },
      ],
    });
  });
});

describe("isValidPublicReportId", () => {
  it("accepts only safe 8-32 char alphanumeric/_/- ids", () => {
    expect(isValidPublicReportId("Abc123_xy9")).toBe(true);
    expect(isValidPublicReportId("12345678")).toBe(true);
    expect(isValidPublicReportId("short")).toBe(false);
    expect(isValidPublicReportId("../secret")).toBe(false);
    expect(isValidPublicReportId("a".repeat(33))).toBe(false);
    expect(isValidPublicReportId("has space12")).toBe(false);
  });
});
