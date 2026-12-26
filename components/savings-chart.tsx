"use client";

import dynamic from "next/dynamic";
import { formatExactUsd } from "@/lib/defaults";
import type { LeverSavingsBreakdown } from "@/lib/engine";
import type { SavingsChartDatum } from "@/components/savings-bar-chart";

const SavingsBarChart = dynamic(
  () =>
    import("@/components/savings-bar-chart").then((mod) => mod.SavingsBarChart),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex h-60 w-full items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 text-xs text-muted-foreground"
        aria-hidden="true"
      >
        Loading chart…
      </div>
    ),
  },
);

interface SavingsChartProps {
  savingsByLever: LeverSavingsBreakdown;
}

const LEVER_META: Array<{
  key: keyof LeverSavingsBreakdown;
  label: string;
  color: string;
}> = [
  { key: "downgradeUsd", label: "Model downgrade", color: "#0b6e55" },
  { key: "cachingUsd", label: "Prompt caching", color: "#15803d" },
  { key: "batchUsd", label: "Batch pricing", color: "#0f766e" },
  { key: "routingUsd", label: "Request routing", color: "#334155" },
];

export function SavingsChart({ savingsByLever }: SavingsChartProps) {
  const data: SavingsChartDatum[] = LEVER_META.map((item) => ({
    label: item.label,
    amount: savingsByLever[item.key],
    color: item.color,
  }));

  const hasAnySavings = data.some((d) => d.amount > 0);

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <div className="mb-4 space-y-1">
        <h3 className="text-base font-semibold text-foreground">
          Monthly savings by lever
        </h3>
        <p className="text-xs text-muted-foreground">
          Non-double-counted savings from each optimization lever. Meterline 20%
          committed capacity is shown separately.
        </p>
      </div>

      {hasAnySavings ? (
        <div
          className="h-60 w-full"
          role="img"
          aria-label="Horizontal bar chart comparing monthly savings from model downgrade, prompt caching, batch pricing, and request routing."
        >
          <SavingsBarChart data={data} />
        </div>
      ) : (
        <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 px-4 text-center text-sm text-muted-foreground">
          No lever savings available for this setup — all four levers are $0.
        </div>
      )}

      {/* Accessible data table fallback for screen readers and exact review */}
      <table className="sr-only">
        <caption>Monthly savings breakdown by lever</caption>
        <thead>
          <tr>
            <th>Lever</th>
            <th>Monthly saving (USD)</th>
          </tr>
        </thead>
        <tbody>
          {data.map((entry) => (
            <tr key={entry.label}>
              <td>{entry.label}</td>
              <td>{formatExactUsd(entry.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
