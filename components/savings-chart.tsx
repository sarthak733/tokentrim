"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatExactUsd, formatUsd } from "@/lib/defaults";
import type { LeverSavingsBreakdown } from "@/lib/engine";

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
  const data = LEVER_META.map((item) => ({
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
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 20, bottom: 4, left: 16 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="#e2e4dd"
              />
              <XAxis
                type="number"
                tickFormatter={(value: number) => formatUsd(value)}
                tick={{ fontSize: 12, fill: "#475569" }}
                axisLine={{ stroke: "#e2e4dd" }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={122}
                tick={{ fontSize: 12, fill: "#0f172a" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "#f1f2ed" }}
                formatter={(value) => [
                  formatExactUsd(Number(value ?? 0)),
                  "Monthly saving",
                ]}
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e2e4dd",
                  backgroundColor: "#ffffff",
                  fontSize: "12px",
                  color: "#0f172a",
                }}
              />
              <Bar dataKey="amount" radius={[0, 6, 6, 0]} maxBarSize={28}>
                {data.map((entry) => (
                  <Cell key={entry.label} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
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
