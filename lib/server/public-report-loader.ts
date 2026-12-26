/**
 * Server-only loader for anonymized public reports.
 * Reads ONLY from public.reports (never public.leads) and re-anonymizes on read.
 */

import { cache } from "react";
import type { WorkloadOptimizationResult } from "@/lib/engine";
import { anonymizeForPublicReport } from "@/lib/public-report";
import { workloadSchema } from "@/lib/schema";
import { getSupabaseAdmin } from "@/lib/server/supabase";

const PUBLIC_REPORT_ID_PATTERN = /^[A-Za-z0-9_-]{8,32}$/;

export interface PublicReportRow {
  id: string;
  workload_json: unknown;
  results_json: unknown;
  pricing_checked_date: string;
  created_at: string;
}

export interface LoadedPublicReport {
  row: PublicReportRow;
  publicData: ReturnType<typeof anonymizeForPublicReport>;
}

function isValidResultPayload(
  value: unknown,
): value is WorkloadOptimizationResult {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    Array.isArray(candidate.lines) &&
    typeof candidate.currentMonthlyUsd === "number" &&
    Number.isFinite(candidate.currentMonthlyUsd) &&
    typeof candidate.optimisedMonthlyUsd === "number" &&
    Number.isFinite(candidate.optimisedMonthlyUsd) &&
    typeof candidate.totalLeverSavingsUsd === "number" &&
    Number.isFinite(candidate.totalLeverSavingsUsd) &&
    typeof candidate.annualSavingsUsd === "number" &&
    Number.isFinite(candidate.annualSavingsUsd)
  );
}

export function isValidPublicReportId(id: string): boolean {
  return PUBLIC_REPORT_ID_PATTERN.test(id);
}

/**
 * Fetches and re-anonymizes a public report by id.
 * Deduplicated per request via React cache(). Never throws on invalid ids or lookup errors.
 */
export const fetchPublicReport = cache(
  async (id: string): Promise<LoadedPublicReport | null> => {
    if (!isValidPublicReportId(id)) {
      return null;
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return null;
    }

    try {
      // Query ONLY the public `reports` table — never `leads`.
      const { data, error } = await supabase
        .from("reports")
        .select(
          "id, workload_json, results_json, pricing_checked_date, created_at",
        )
        .eq("id", id)
        .maybeSingle();

      if (error || !data) {
        return null;
      }

      const parsedWorkload = workloadSchema.safeParse(data.workload_json);
      if (!parsedWorkload.success || !isValidResultPayload(data.results_json)) {
        return null;
      }

      // Defense in depth: re-anonymize on read so labels are always "Workload 1", "Workload 2", ...
      const publicData = anonymizeForPublicReport(
        parsedWorkload.data,
        data.results_json,
      );

      return { row: data as PublicReportRow, publicData };
    } catch {
      return null;
    }
  },
);
