"use client";

import Link from "next/link";
import { AlertCircle, ArrowRight, Bell, CheckCircle2, Info, PhoneCall } from "lucide-react";
import { SavingsChart } from "@/components/savings-chart";
import {
  QUALITY_TIER_LABELS,
  TASK_TYPE_LABELS,
  describeOptionTradeOff,
  formatExactUsd,
  formatInt,
  formatUsd,
  getLineTodoNotices,
} from "@/lib/defaults";
import { getModelPricing } from "@/lib/pricing";
import type { WorkloadOptimizationResult } from "@/lib/engine";
import type { LeadIntent, WorkloadLine } from "@/lib/schema";
import {
  FRONTIER_ROUTING_ALLOWED_TASKS,
  ROUTING_EASY_SHARE_BY_TASK,
  TASK_TYPES,
} from "@/lib/tiers";
import { cn } from "@/lib/utils";

interface ResultsViewProps {
  result: WorkloadOptimizationResult;
  workloadLines: readonly WorkloadLine[];
  isExample: boolean;
  isPublicView?: boolean;
  onSelectLeadIntent?: (intent: LeadIntent) => void;
}

const TIER_BADGE_CLASSES = {
  frontier: "border-slate-300 bg-slate-100 text-slate-800",
  mid: "border-emerald-200 bg-emerald-50 text-emerald-900",
  small: "border-teal-200 bg-teal-50 text-teal-900",
} as const;

export function ResultsView({
  result,
  workloadLines,
  isExample,
  isPublicView = false,
  onSelectLeadIntent,
}: ResultsViewProps) {
  const showHighSavingsCta = !isExample && result.totalLeverSavingsUsd > 1000;
  const showLowSavingsNotice = !isExample && result.totalLeverSavingsUsd < 50;
  const isZeroOrNearZero = result.totalLeverSavingsUsd < 1;

  return (
    <section
      id="results"
      aria-labelledby="results-heading"
      className="scroll-mt-6 space-y-6"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2
            id="results-heading"
            className="text-xl font-semibold tracking-tight text-foreground"
          >
            {isExample ? "Example cost breakdown" : "Your cost breakdown"}
          </h2>
          {isExample && (
            <span className="inline-flex items-center rounded-full border border-warning-border bg-warning-soft px-2.5 py-0.5 text-xs font-medium text-warning">
              Example
            </span>
          )}
        </div>
        {!isPublicView && (
          <a
            href="#workload"
            className="text-sm font-medium text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
          >
            Edit workload ↑
          </a>
        )}
      </div>

      {/* Headline Metrics */}
      <div className="space-y-2">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Current monthly spend
            </p>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
              {formatUsd(result.currentMonthlyUsd)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              List-price baseline ({formatExactUsd(result.currentMonthlyUsd)}/mo)
            </p>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Optimised monthly spend
            </p>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
              {formatUsd(result.optimisedMonthlyUsd)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Saving {formatExactUsd(result.totalLeverSavingsUsd)}/mo before
              Meterline
            </p>
          </div>

          <div className="rounded-xl border border-savings-border bg-savings-soft p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium uppercase tracking-wide text-savings">
                Annual savings
              </p>
              {isExample && (
                <span className="rounded-full border border-warning-border bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning">
                  Example
                </span>
              )}
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-savings tabular-nums">
              {formatUsd(result.annualSavingsUsd)}
            </p>
            <p className="mt-1 text-xs text-savings/90">
              Lever savings × 12 (excludes Meterline 20%)
            </p>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Estimates are for pay-per-token API usage, not ChatGPT or Codex
          subscriptions.
        </p>
      </div>

      {/* Verdict Banner — strictly hidden while showing example data */}
      {isExample ? (
        <div className="rounded-xl border border-warning-border bg-warning-soft px-5 py-4 text-sm text-warning">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              <strong>Example result only.</strong> Enter your own workload
              above (or click <strong>Start with my own</strong>) to get your
              real cost verdict, savings breakdown, and Meterline eligibility.
            </p>
          </div>
        </div>
      ) : showHighSavingsCta ? (
        <div className="rounded-xl border-2 border-foreground bg-foreground px-5 py-5 text-primary-foreground sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary-foreground/80">
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                Meterline committed capacity
              </div>
              <h3 className="text-lg font-semibold tracking-tight">
                Capture more of your {formatUsd(result.totalLeverSavingsUsd)}/mo
                savings
              </h3>
              <p className="max-w-xl text-sm text-primary-foreground/85">
                On top of the model and pricing levers above, a flat 20%
                Meterline commitment could cut another{" "}
                <strong className="tabular-nums">
                  {formatExactUsd(result.meterlineCommitmentDiscountUsd)}/mo
                </strong>
                .{" "}
                {isPublicView
                  ? "Run your own workload estimate on TokenTrim to test your numbers."
                  : "Request a call below and we'll attach this anonymized cost breakdown."}
              </p>
            </div>
            {isPublicView ? (
              <Link
                href="/"
                className="shrink-0 rounded-md border border-primary-foreground/30 bg-primary-foreground/15 px-4 py-2 text-center text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/25"
              >
                Run your own estimate →
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => onSelectLeadIntent?.("meterline_call")}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-primary-foreground/30 bg-primary-foreground px-4 py-2.5 text-center text-xs font-semibold text-foreground transition-colors hover:bg-primary-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/50"
              >
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                Request a call with Meterline
              </button>
            )}
          </div>
        </div>
      ) : showLowSavingsNotice ? (
        <div className="rounded-xl border border-border bg-surface px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              {isZeroOrNearZero ? (
                <>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-savings">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Already efficient
                  </div>
                  <h3 className="text-base font-semibold text-foreground">
                    Already efficient — no meaningful lever savings found (
                    {formatExactUsd(result.totalLeverSavingsUsd)}/month).
                  </h3>
                  <p className="max-w-xl text-sm text-muted-foreground">
                    We won&apos;t invent savings. You can leave your email below
                    and save your stack snapshot — automatic price-drop alerts
                    aren&apos;t live yet, so we&apos;ll only reach out if we
                    ship them.
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <Info className="h-4 w-4" aria-hidden="true" />
                    Under $50/month
                  </div>
                  <h3 className="text-base font-semibold text-foreground">
                    Savings are small in dollar terms (
                    {formatExactUsd(result.totalLeverSavingsUsd)}/month).
                  </h3>
                  <p className="max-w-xl text-sm text-muted-foreground">
                    We won&apos;t invent bigger savings. You can leave your
                    email below and save your stack snapshot — automatic
                    price-drop alerts aren&apos;t live yet, so we&apos;ll only
                    reach out if we ship them.
                  </p>
                </>
              )}
            </div>
            {isPublicView ? (
              <Link
                href="/"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                Run your own estimate →
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => onSelectLeadIntent?.("price_drop_alert")}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/25"
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                Tell me when prices drop
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-surface px-5 py-4 text-sm text-muted-foreground">
          Your lever savings are{" "}
          <strong className="text-foreground tabular-nums">
            {formatExactUsd(result.totalLeverSavingsUsd)}/mo
          </strong>
          . Meterline&apos;s flat 20% committed-capacity estimate is shown
          separately below.
        </div>
      )}

      {/* Savings Chart + Separate Meterline 20% Card */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SavingsChart savingsByLever={result.savingsByLever} />
        </div>

        <aside
          aria-label="Separate Meterline committed capacity estimate"
          className="flex flex-col justify-between rounded-xl border border-dashed border-savings-border bg-savings-soft/50 p-5"
        >
          <div className="space-y-2">
            <span className="inline-flex items-center rounded-full border border-savings-border bg-surface px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-savings">
              Shown separately
            </span>
            <h3 className="text-base font-semibold text-foreground">
              Meterline 20% commitment
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Assumes a flat 20% discount off the optimised list price above.
              Excluded from the chart and annual savings headline so you can
              evaluate list-price levers on their own.
            </p>
          </div>

          <dl className="mt-5 space-y-2 border-t border-savings-border/70 pt-4 text-sm">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-muted-foreground">Extra monthly saving</dt>
              <dd className="font-semibold text-savings tabular-nums">
                {formatExactUsd(result.meterlineCommitmentDiscountUsd)}/mo
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-muted-foreground">
                Post-Meterline monthly
              </dt>
              <dd className="font-semibold text-foreground tabular-nums">
                {formatExactUsd(result.postMeterlineMonthlyUsd)}/mo
              </dd>
            </div>
          </dl>
        </aside>
      </div>

      {/* Per-Line Breakdowns */}
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-foreground">
          Per-workload breakdown
        </h3>

        {result.lines.map((lineResult, idx) => {
          const inputLine = workloadLines[idx];
          const todoNotices = inputLine
            ? getLineTodoNotices(
                inputLine,
                lineResult.targetModelId,
                lineResult.routedEasyModelId,
              )
            : [];

          const changeLabel =
            lineResult.selectedLever === "downgrade"
              ? `Switch to ${lineResult.targetModelName}`
              : lineResult.selectedLever === "routing" &&
                  lineResult.routedEasyModelName
                ? `Route ${Math.round(lineResult.routedEasyShare * 100)}% to ${lineResult.routedEasyModelName}`
                : "Keep current model";

          return (
            <article
              key={lineResult.lineId}
              className="rounded-xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              {/* Line header */}
              <div className="flex flex-col gap-3 border-b border-border/80 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-semibold text-foreground">
                      {lineResult.label}
                    </h4>
                    {lineResult.isOptionalFrontierRoutingTradeoff && (
                      <span className="inline-flex items-center rounded-full border border-warning-border bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning">
                        Optional trade-off
                      </span>
                    )}
                    {isExample && (
                      <span className="inline-flex items-center rounded-full border border-warning-border bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning">
                        Example
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                    <span>
                      {lineResult.currentModelName}{" "}
                      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                        {lineResult.currentModelId}
                      </code>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="font-medium text-foreground">
                      {changeLabel}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-baseline gap-4 sm:flex-col sm:items-end sm:gap-0.5">
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {formatExactUsd(lineResult.currentMonthlyUsd)} →{" "}
                    <strong className="text-foreground">
                      {formatExactUsd(lineResult.optimisedMonthlyUsd)}/mo
                    </strong>
                  </p>
                  <p className="text-base font-semibold text-savings tabular-nums">
                    {lineResult.totalLeverSavingsUsd > 0
                      ? `Save ${formatExactUsd(lineResult.totalLeverSavingsUsd)}/mo`
                      : "$0/mo saved"}
                  </p>
                </div>
              </div>

              {/* Reason sentence */}
              <p className="mt-3 text-sm leading-relaxed text-foreground">
                {lineResult.reason}
              </p>

              {/* Per-lever chip row */}
              <div className="mt-3 flex flex-wrap gap-2 text-xs tabular-nums">
                <span className="rounded-md bg-muted px-2 py-1 text-foreground">
                  Downgrade: {formatExactUsd(lineResult.savings.downgradeUsd)}
                </span>
                <span className="rounded-md bg-muted px-2 py-1 text-foreground">
                  Routing: {formatExactUsd(lineResult.savings.routingUsd)}
                </span>
                <span className="rounded-md bg-muted px-2 py-1 text-foreground">
                  Caching: {formatExactUsd(lineResult.savings.cachingUsd)}
                </span>
                <span className="rounded-md bg-muted px-2 py-1 text-foreground">
                  Batch: {formatExactUsd(lineResult.savings.batchUsd)}
                </span>
              </div>

              {/* TODO lever notices directly on this line */}
              {todoNotices.length > 0 && (
                <ul className="mt-3 space-y-1.5 rounded-lg border border-warning-border bg-warning-soft px-3.5 py-2.5 text-xs text-warning">
                  {todoNotices.map((notice) => (
                    <li key={notice} className="flex items-start gap-2">
                      <AlertCircle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{notice}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Engine notes (DeepSeek peak/off-peak caveat, must_stay_frontier mid-tier warning) */}
              {lineResult.notes.length > 0 && (
                <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                  {lineResult.notes.map((note) => (
                    <li key={note} className="flex items-start gap-2">
                      <Info
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Top 3 Model Options */}
              {lineResult.topThreeOptions.length > 0 && (
                <div className="mt-4 overflow-x-auto">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Top 3 qualifying options (uncached list price)
                  </p>
                  <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs font-medium text-muted-foreground">
                        <th className="py-2 pr-3">Model</th>
                        <th className="py-2 pr-3">Tier</th>
                        <th className="py-2 pr-3 text-right">Monthly list</th>
                        <th className="py-2">Trade-off</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {lineResult.topThreeOptions.map((option) => {
                        const isCurrent =
                          option.modelId === lineResult.currentModelId;
                        const exactProviderLabel =
                          getModelPricing(lineResult.currentModelId)
                            ?.providerLabel ?? option.providerLabel;
                        const costsMoreDiff =
                          option.monthlyListCostUsd -
                          lineResult.currentMonthlyUsd;
                        return (
                          <tr key={option.modelId}>
                            <td className="py-2.5 pr-3 align-top">
                              <div className="font-medium text-foreground">
                                {option.displayName}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {option.providerLabel} ·{" "}
                                <code className="font-mono">
                                  {option.modelId}
                                </code>
                              </div>
                            </td>
                            <td className="py-2.5 pr-3 align-top">
                              <span
                                className={cn(
                                  "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
                                  TIER_BADGE_CLASSES[option.tier],
                                )}
                              >
                                {QUALITY_TIER_LABELS[option.tier]}
                              </span>
                            </td>
                            <td className="py-2.5 pr-3 text-right align-top tabular-nums">
                              <div className="font-medium text-foreground">
                                {formatExactUsd(option.monthlyListCostUsd)}
                              </div>
                              {!isCurrent && costsMoreDiff > 0.005 && (
                                <div className="mt-0.5 text-[11px] font-medium text-warning">
                                  +{formatExactUsd(costsMoreDiff)}/month more
                                  than today
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 align-top text-xs leading-relaxed text-muted-foreground">
                              {describeOptionTradeOff({
                                modelId: option.modelId,
                                tier: option.tier,
                                monthlyListCostUsd: option.monthlyListCostUsd,
                                currentMonthlyUsd: lineResult.currentMonthlyUsd,
                                currentProviderLabel: exactProviderLabel,
                                optionProviderLabel: option.providerLabel,
                                usedLongContextTier: option.usedLongContextTier,
                                usedOffPeakRates: option.usedOffPeakRates,
                                isCurrent,
                              })}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Assumptions */}
      <div className="rounded-xl border border-border bg-surface p-5">
        <h3 className="text-base font-semibold text-foreground">
          Assumptions &amp; methodology
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-2">
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <strong className="text-foreground">Cache hit rate:</strong>{" "}
              {Math.round(result.assumptions.cacheHitRate * 100)}% of repeated
              prefix tokens are billed as cache reads;{" "}
              {Math.round((1 - result.assumptions.cacheHitRate) * 100)}% are
              billed as cache writes (using each provider&apos;s documented
              write price where published).
            </li>
            <li>
              <strong className="text-foreground">Lever order:</strong>{" "}
              Downgrade <em>or</em> routing (never both on one line), then
              prompt caching on the target model, then batch pricing (stacked
              only where officially documented), then Meterline 20% separately.
            </li>
            <li>
              <strong className="text-foreground">Unverified levers:</strong>{" "}
              Any pricing lever marked <code>TODO</code> in{" "}
              <code>PRICING_SOURCES.md</code> counts as $0 savings (noted on
              each affected line above).
            </li>
            <li>
              <strong className="text-foreground">Meterline commitment:</strong>{" "}
              Flat {Math.round(result.assumptions.meterlineDiscountRatio * 100)}
              % off optimised list price, excluded from headline annual savings.
            </li>
            <li>
              <strong className="text-foreground">Pricing checked:</strong>{" "}
              2026-12-23 from official provider pricing pages. Cache storage on
              explicit-cache models uses{" "}
              {formatInt(result.assumptions.hoursPerMonth)} hours/month.
            </li>
          </ul>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Assumed routing easy-request splits
            </p>
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-1.5 pr-2">Task</th>
                  <th className="py-1.5 pr-2 text-right">Easy share</th>
                  <th className="py-1.5">Frontier allowed?</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {TASK_TYPES.map((task) => (
                  <tr key={task}>
                    <td className="py-1.5 pr-2 text-foreground">
                      {TASK_TYPE_LABELS[task]}
                    </td>
                    <td className="py-1.5 pr-2 text-right font-medium text-foreground tabular-nums">
                      {Math.round(ROUTING_EASY_SHARE_BY_TASK[task] * 100)}%
                    </td>
                    <td className="py-1.5 text-muted-foreground">
                      {FRONTIER_ROUTING_ALLOWED_TASKS.has(task)
                        ? "Optional trade-off"
                        : "No (0%)"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
