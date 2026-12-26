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

export interface SavingsChartDatum {
  label: string;
  amount: number;
  color: string;
}

interface SavingsBarChartProps {
  data: SavingsChartDatum[];
}

export function SavingsBarChart({ data }: SavingsBarChartProps) {
  return (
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
  );
}
