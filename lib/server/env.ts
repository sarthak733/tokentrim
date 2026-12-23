/**
 * Server-only environment accessor.
 * Never import this file from client components.
 */

export function getServerEnv() {
  return {
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    llmProvider: process.env.LLM_PROVIDER ?? "",
    llmApiKey: process.env.LLM_API_KEY ?? "",
    llmModel: process.env.LLM_MODEL ?? "",
    llmDailyBudgetUsd: Number(process.env.LLM_DAILY_BUDGET_USD ?? "5"),
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    resendApiKey: process.env.RESEND_API_KEY ?? "",
    resendFromEmail: process.env.RESEND_FROM_EMAIL ?? "",
    rateLimitSalt: process.env.RATE_LIMIT_SALT ?? "",
  };
}
