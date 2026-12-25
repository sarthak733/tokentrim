/**
 * Public report anonymization helpers.
 * Strips all user-written workload labels, AI-written intake notes, and lead PII
 * so public /r/[id] pages can never leak company names or personal data.
 */

import type { WorkloadOptimizationResult } from "@/lib/engine";
import type { Workload } from "@/lib/schema";

export interface PublicReportData {
  workload: Workload;
  result: WorkloadOptimizationResult;
}

/**
 * Replaces every line label with "Workload 1", "Workload 2", ...
 * and returns a fresh object containing only deterministic engine output
 * and numeric/enum workload fields (no labels, no AI notes, no email/company).
 */
export function anonymizeForPublicReport(
  workload: Workload,
  result: WorkloadOptimizationResult,
): PublicReportData {
  const publicWorkload: Workload = {
    lines: workload.lines.map((line, index) => ({
      id: `workload-${index + 1}`,
      label: `Workload ${index + 1}`,
      provider: line.provider,
      modelId: line.modelId,
      requestsPerMonth: line.requestsPerMonth,
      avgInputTokens: line.avgInputTokens,
      avgOutputTokens: line.avgOutputTokens,
      taskType: line.taskType,
      qualityRequirement: line.qualityRequirement,
      repeatedPrefixShare: line.repeatedPrefixShare,
      batchableShare: line.batchableShare,
    })),
  };

  const publicResult: WorkloadOptimizationResult = {
    ...result,
    lines: result.lines.map((lineResult, index) => ({
      ...lineResult,
      lineId: `workload-${index + 1}`,
      label: `Workload ${index + 1}`,
    })),
  };

  return {
    workload: publicWorkload,
    result: publicResult,
  };
}
