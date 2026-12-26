/**
 * Pure Open Graph summary & metadata builders for public /r/[id] reports.
 * Only consumes numeric aggregate savings figures — never reads email,
 * company name, or custom workload labels.
 */

import type { Metadata } from "next";
import { APP_CONFIG } from "@/lib/config";
import { formatExactUsd, formatUsd } from "@/lib/defaults";
import type { WorkloadOptimizationResult } from "@/lib/engine";

export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_CONTENT_TYPE = "image/png";

/** Matches the savings thresholds used in components/results-view.tsx. */
export const ZERO_SAVINGS_MONTHLY_THRESHOLD_USD = 1;
export const LOW_SAVINGS_MONTHLY_THRESHOLD_USD = 50;

const DEFAULT_SITE_URL = "http://localhost:3000";

export type PublicReportSavingsTier =
  | "not_found"
  | "zero"
  | "low"
  | "meaningful";

export type PublicReportNumericSummary = Pick<
  WorkloadOptimizationResult,
  | "currentMonthlyUsd"
  | "optimisedMonthlyUsd"
  | "totalLeverSavingsUsd"
  | "annualSavingsUsd"
>;

export interface PublicReportOgSummary {
  tier: PublicReportSavingsTier;
  badgeLabel: string;
  eyebrow: string;
  headline: string;
  subtext: string;
  caption: string;
  footnote: string;
  metaTitle: string;
  metaDescription: string;
  imageAlt: string;
}

function sanitizeUsd(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }
  return value;
}

/**
 * Normalizes NEXT_PUBLIC_SITE_URL to an origin/base URL without trailing slashes.
 * Only accepts http/https URLs; falls back to localhost when unset or malformed.
 */
export function normalizeSiteUrl(rawSiteUrl: string | undefined): string {
  const trimmed = (rawSiteUrl ?? "").trim().replace(/\/+$/, "");
  if (!trimmed) {
    return DEFAULT_SITE_URL;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return DEFAULT_SITE_URL;
    }
    return parsed.toString().replace(/\/+$/, "");
  } catch {
    return DEFAULT_SITE_URL;
  }
}

/**
 * Produces honest OG image copy and metadata text for a public report.
 * Pass null when the report id is invalid or does not exist.
 */
export function buildPublicReportOgSummary(
  result: PublicReportNumericSummary | null,
): PublicReportOgSummary {
  if (!result) {
    return {
      tier: "not_found",
      badgeLabel: "Saved report",
      eyebrow: "Report unavailable",
      headline: "Report not found",
      subtext:
        "This saved report link does not exist or could not be loaded.",
      caption: "Run your own anonymized LLM cost estimate.",
      footnote: "Estimates are for pay-per-token API usage.",
      metaTitle: `Report not found — ${APP_CONFIG.name}`,
      metaDescription: `This anonymized LLM cost report could not be found. Run your own estimate on ${APP_CONFIG.name}.`,
      imageAlt: `${APP_CONFIG.name} — Report not found`,
    };
  }

  const currentMonthly = sanitizeUsd(result.currentMonthlyUsd);
  const optimisedMonthly = sanitizeUsd(result.optimisedMonthlyUsd);
  const monthlySavings = sanitizeUsd(result.totalLeverSavingsUsd);
  const annualSavings = sanitizeUsd(result.annualSavingsUsd);

  if (monthlySavings < ZERO_SAVINGS_MONTHLY_THRESHOLD_USD) {
    return {
      tier: "zero",
      badgeLabel: "Already efficient",
      eyebrow: "Annual savings estimate",
      headline: "Already efficient",
      subtext: "No meaningful lever savings found on this stack.",
      caption: `Current spend: ${formatUsd(currentMonthly)}/mo`,
      footnote: "Pay-per-token API estimate · We don't invent savings.",
      metaTitle: `Already efficient — LLM cost report | ${APP_CONFIG.name}`,
      metaDescription: `No meaningful lever savings found on this anonymized LLM stack. Current spend: ${formatUsd(currentMonthly)}/mo.`,
      imageAlt: `${APP_CONFIG.name} — Already efficient, no meaningful lever savings found`,
    };
  }

  if (monthlySavings < LOW_SAVINGS_MONTHLY_THRESHOLD_USD) {
    const exactMonthly = formatExactUsd(monthlySavings);
    const formattedAnnual = formatUsd(annualSavings);
    return {
      tier: "low",
      badgeLabel: "Small savings",
      eyebrow: "Annual savings estimate",
      headline: "Small savings found",
      subtext: `${exactMonthly}/mo (${formattedAnnual}/yr) across list-price levers.`,
      caption: `Current: ${formatUsd(currentMonthly)}/mo · Optimised: ${formatUsd(optimisedMonthly)}/mo`,
      footnote: "Pay-per-token API estimate · Excludes Meterline 20%.",
      metaTitle: `Saved LLM cost report (${exactMonthly}/mo) — ${APP_CONFIG.name}`,
      metaDescription: `Savings are small in dollar terms (${exactMonthly}/mo, ${formattedAnnual}/yr) on this anonymized LLM stack.`,
      imageAlt: `${APP_CONFIG.name} — Small savings found: ${exactMonthly}/mo (${formattedAnnual}/yr)`,
    };
  }

  const formattedAnnual = formatUsd(annualSavings);
  const formattedMonthly = formatUsd(monthlySavings);
  return {
    tier: "meaningful",
    badgeLabel: "Anonymized report",
    eyebrow: "Estimated annual savings",
    headline: `${formattedAnnual}/yr`,
    subtext: `Save ${formattedMonthly}/mo across model, routing, caching, and batch levers.`,
    caption: `Current: ${formatUsd(currentMonthly)}/mo · Optimised: ${formatUsd(optimisedMonthly)}/mo`,
    footnote: "Pay-per-token API estimate · Excludes Meterline 20%.",
    metaTitle: `Save ${formattedAnnual}/yr — LLM cost report | ${APP_CONFIG.name}`,
    metaDescription: `Anonymized LLM cost report: ${formatUsd(currentMonthly)}/mo down to ${formatUsd(optimisedMonthly)}/mo (${formattedAnnual}/yr in lever savings).`,
    imageAlt: `${APP_CONFIG.name} — Estimated annual savings: ${formattedAnnual}/yr`,
  };
}

/**
 * Builds Next.js Metadata with openGraph and twitter (summary_large_image)
 * using absolute URLs derived from NEXT_PUBLIC_SITE_URL.
 */
export function buildPublicReportMetadata(params: {
  id: string;
  siteUrl: string | undefined;
  result: PublicReportNumericSummary | null;
}): Metadata {
  const baseUrl = normalizeSiteUrl(params.siteUrl);
  const summary = buildPublicReportOgSummary(params.result);
  const encodedId = encodeURIComponent(params.id);
  const pageUrl = `${baseUrl}/r/${encodedId}`;
  const ogImageUrl = `${baseUrl}/r/${encodedId}/opengraph-image`;

  const imageDescriptor = {
    url: ogImageUrl,
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
    alt: summary.imageAlt,
    type: OG_IMAGE_CONTENT_TYPE,
  };

  return {
    metadataBase: new URL(baseUrl),
    title: summary.metaTitle,
    description: summary.metaDescription,
    ...(params.result === null
      ? { robots: { index: false, follow: false } }
      : {}),
    openGraph: {
      type: "website",
      siteName: APP_CONFIG.name,
      title: summary.metaTitle,
      description: summary.metaDescription,
      url: pageUrl,
      images: [imageDescriptor],
    },
    twitter: {
      card: "summary_large_image",
      title: summary.metaTitle,
      description: summary.metaDescription,
      images: [imageDescriptor],
    },
  };
}
