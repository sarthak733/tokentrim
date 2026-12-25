/**
 * Server-only environment accessor.
 * Never import this file from client components.
 */

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const MAX_DAILY_LLM_BUDGET_USD = 5;

/**
 * Parses LLM_DAILY_BUDGET_USD and hard-clamps it to [0, 5].
 * Empty defaults to $5; negative, NaN, or non-finite values fail closed to $0.
 */
export function clampDailyBudgetUsd(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") {
    return MAX_DAILY_LLM_BUDGET_USD;
  }
  const parsed = Number(raw.trim());
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0;
  }
  return Math.min(parsed, MAX_DAILY_LLM_BUDGET_USD);
}

export function getServerEnv() {
  const siteUrlRaw = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ).trim();
  return {
    siteUrl: siteUrlRaw.replace(/\/+$/, ""),
    geminiApiKey: (process.env.GEMINI_API_KEY ?? "").trim(),
    llmModel: (process.env.LLM_MODEL ?? "").trim() || DEFAULT_GEMINI_MODEL,
    llmDailyBudgetUsd: clampDailyBudgetUsd(process.env.LLM_DAILY_BUDGET_USD),
    supabaseUrl: (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim(),
    supabaseServiceRoleKey: (
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""
    ).trim(),
    resendApiKey: (process.env.RESEND_API_KEY ?? "").trim(),
    resendFromEmail: (process.env.RESEND_FROM_EMAIL ?? "").trim(),
    rateLimitSalt: (process.env.RATE_LIMIT_SALT ?? "").trim(),
    isVercel: process.env.VERCEL === "1" || process.env.VERCEL === "true",
  };
}

export function isSupabaseConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.supabaseUrl && env.supabaseServiceRoleKey);
}

export function isAiIntakeConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(
    env.geminiApiKey &&
      env.llmDailyBudgetUsd > 0 &&
      env.supabaseUrl &&
      env.supabaseServiceRoleKey &&
      env.rateLimitSalt,
  );
}
