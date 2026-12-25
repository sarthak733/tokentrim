/**
 * Server-only atomic daily LLM spend guard.
 *
 * Cost math for default model `gemini-3.5-flash-lite` (verified 2026-12-23 in PRICING_SOURCES.md):
 *   - Input:  $0.30 / 1M tokens
 *   - Output: $2.50 / 1M tokens (includes thinking tokens)
 *   - Conservative worst-case input tokens per call:  4,000 tokens -> $0.00120
 *   - Hard maxOutputTokens per call:                  2,048 tokens -> $0.00512
 *   - Worst-case exact total:                                         $0.00632
 *   - Reservation ceiling (rounded up with margin):                   $0.01000 / call
 *
 * Critical invariant:
 *   - If Gemini times out, errors, or returns missing/incomplete usageMetadata,
 *     the FULL reservation is KEPT. Never refund a reservation.
 */

import { getModelPricing } from "@/lib/pricing";
import { getServerEnv } from "@/lib/server/env";
import { getSupabaseAdmin } from "@/lib/server/supabase";

export const INTAKE_MAX_OUTPUT_TOKENS = 2048;
export const INTAKE_WORST_CASE_INPUT_TOKENS = 4000;
export const FALLBACK_RESERVATION_USD = 0.01;
const TOKENS_PER_MILLION = 1_000_000;

export interface ConfirmedTokenUsage {
  promptTokens: number;
  outputTokens: number;
}

export function getUtcDayString(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/**
 * Computes a conservative per-call reservation ceiling rounded up to $0.01
 * (never lower than $0.01) so worst-case cost is reserved before calling Gemini.
 */
export function computeReservationUsd(modelId: string): number {
  const pricing = getModelPricing(modelId);
  if (!pricing) {
    return FALLBACK_RESERVATION_USD;
  }
  const exactWorstCase =
    (INTAKE_WORST_CASE_INPUT_TOKENS / TOKENS_PER_MILLION) *
      pricing.inputPerMillionUsd +
    (INTAKE_MAX_OUTPUT_TOKENS / TOKENS_PER_MILLION) *
      pricing.outputPerMillionUsd;
  const roundedUpCent = Math.ceil(exactWorstCase * 100) / 100;
  return Math.max(FALLBACK_RESERVATION_USD, roundedUpCent);
}

/**
 * Computes actual dollar cost from confirmed Gemini token usage.
 */
export function computeActualUsageUsd(
  modelId: string,
  usage: ConfirmedTokenUsage,
): number {
  const pricing = getModelPricing(modelId);
  const inputRate = pricing?.inputPerMillionUsd ?? 0.3;
  const outputRate = pricing?.outputPerMillionUsd ?? 2.5;
  const cost =
    (usage.promptTokens / TOKENS_PER_MILLION) * inputRate +
    (usage.outputTokens / TOKENS_PER_MILLION) * outputRate;
  return Math.max(0, Number(cost.toFixed(6)));
}

export type ReserveBudgetResult =
  | { reserved: true; day: string; reservedUsd: number; dailyCapUsd: number }
  | { reserved: false; reason: "cap_reached" | "unavailable" };

export interface BudgetStore {
  reserve(day: string, reserveUsd: number, dailyCapUsd: number): Promise<boolean | null>;
  reconcile(day: string, reservedUsd: number, actualUsd: number): Promise<void>;
}

const supabaseBudgetStore: BudgetStore = {
  async reserve(day, reserveUsd, dailyCapUsd) {
    const supabase = getSupabaseAdmin();
    if (!supabase) return null;
    try {
      const { data, error } = await supabase.rpc("reserve_llm_budget", {
        p_day: day,
        p_reserve_usd: reserveUsd,
        p_daily_cap_usd: dailyCapUsd,
      });
      if (error || typeof data !== "boolean") return null;
      return data;
    } catch {
      return null;
    }
  },
  async reconcile(day, reservedUsd, actualUsd) {
    const supabase = getSupabaseAdmin();
    if (!supabase) return;
    try {
      await supabase.rpc("reconcile_llm_budget", {
        p_day: day,
        p_reserved_usd: reservedUsd,
        p_actual_usd: actualUsd,
      });
    } catch {
      // If reconciliation fails, keep the full conservative reservation.
    }
  },
};

export async function reserveLlmBudget(params?: {
  modelId?: string;
  dailyCapUsd?: number;
  now?: Date;
  store?: BudgetStore;
}): Promise<ReserveBudgetResult> {
  const env = getServerEnv();
  const modelId = params?.modelId ?? env.llmModel;
  const rawCap = params?.dailyCapUsd ?? env.llmDailyBudgetUsd;
  const dailyCapUsd = Number.isFinite(rawCap)
    ? Math.min(Math.max(rawCap, 0), 5)
    : 0;

  if (dailyCapUsd <= 0) {
    return { reserved: false, reason: "cap_reached" };
  }

  const day = getUtcDayString(params?.now);
  const reservedUsd = computeReservationUsd(modelId);
  if (reservedUsd > dailyCapUsd) {
    return { reserved: false, reason: "cap_reached" };
  }

  const store = params?.store ?? supabaseBudgetStore;
  const result = await store.reserve(day, reservedUsd, dailyCapUsd);
  if (result === null) {
    return { reserved: false, reason: "unavailable" };
  }
  if (!result) {
    return { reserved: false, reason: "cap_reached" };
  }

  return { reserved: true, day, reservedUsd, dailyCapUsd };
}

/**
 * Reconciles a completed reservation ONLY when confirmed token usage metadata
 * was returned by Gemini. If `usage` is null/undefined, this is a no-op and
 * the full reservation remains permanently held against the daily cap.
 */
export async function reconcileLlmBudgetIfConfirmed(params: {
  day: string;
  reservedUsd: number;
  modelId: string;
  usage: ConfirmedTokenUsage | null | undefined;
  store?: BudgetStore;
}): Promise<boolean> {
  if (!params.usage) {
    return false;
  }
  const actualUsd = computeActualUsageUsd(params.modelId, params.usage);
  const store = params.store ?? supabaseBudgetStore;
  await store.reconcile(params.day, params.reservedUsd, actualUsd);
  return true;
}
