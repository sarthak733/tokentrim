import { NextResponse } from "next/server";
import { intakeRequestSchema } from "@/lib/schema";
import {
  reconcileLlmBudgetIfConfirmed,
  reserveLlmBudget,
} from "@/lib/server/budget";
import { getServerEnv, isAiIntakeConfigured } from "@/lib/server/env";
import { runGeminiIntake } from "@/lib/server/gemini-intake";
import {
  RATE_LIMIT_RULES,
  checkRateLimit,
  getClientIp,
} from "@/lib/server/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid request body. Please use the manual form below.",
        manualFallback: true,
      },
      { status: 400 },
    );
  }

  const parsed = intakeRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ??
      "Enter a valid workload description (up to 2,000 characters).";
    return NextResponse.json(
      {
        error: message,
        manualFallback: true,
      },
      { status: 400 },
    );
  }

  const env = getServerEnv();
  if (!isAiIntakeConfigured()) {
    return NextResponse.json(
      {
        error:
          "Plain-English AI intake is currently turned off. Please use the manual form below.",
        manualFallback: true,
      },
      { status: 503 },
    );
  }

  // 1. Atomic per-IP rate limit (fail closed)
  const ip = getClientIp(request.headers);
  const rateLimit = await checkRateLimit({
    kind: "ip",
    rawValue: ip,
    endpoint: RATE_LIMIT_RULES.intakePerIp.endpoint,
    limit: RATE_LIMIT_RULES.intakePerIp.limit,
    windowSeconds: RATE_LIMIT_RULES.intakePerIp.windowSeconds,
  });

  if (!rateLimit.allowed) {
    const isUnavailable = rateLimit.reason === "unavailable";
    return NextResponse.json(
      {
        error: isUnavailable
          ? "AI intake is temporarily unavailable (rate-limit check failed). Please use the manual form below."
          : "You've reached the hourly limit for AI extraction. Please use the manual form below.",
        manualFallback: true,
      },
      { status: isUnavailable ? 503 : 429 },
    );
  }

  // 2. Atomic daily LLM spend reservation BEFORE calling Gemini (fail closed)
  const reservation = await reserveLlmBudget({
    modelId: env.llmModel,
    dailyCapUsd: env.llmDailyBudgetUsd,
  });

  if (!reservation.reserved) {
    const isUnavailable = reservation.reason === "unavailable";
    return NextResponse.json(
      {
        error: isUnavailable
          ? "AI intake is temporarily unavailable (spend-cap check failed). Please use the manual form below."
          : "Today's AI extraction budget has been reached. Please use the manual form below.",
        manualFallback: true,
      },
      { status: isUnavailable ? 503 : 429 },
    );
  }

  // 3. Call Gemini with strict timeout + structured JSON output
  const result = await runGeminiIntake({
    description: parsed.data.description,
    apiKey: env.geminiApiKey,
    model: env.llmModel,
  });

  // 4. Reconcile ONLY when Gemini returned confirmed token usageMetadata.
  //    If the call timed out, errored, or omitted usageMetadata, keep the FULL reservation.
  await reconcileLlmBudgetIfConfirmed({
    day: reservation.day,
    reservedUsd: reservation.reservedUsd,
    modelId: env.llmModel,
    usage: result.usage,
  });

  if (!result.ok) {
    const status =
      result.code === "timeout"
        ? 504
        : result.code === "invalid_output"
          ? 502
          : 502;
    return NextResponse.json(
      {
        error: result.message,
        manualFallback: true,
      },
      { status },
    );
  }

  return NextResponse.json({
    ok: true,
    lines: result.data.lines,
    notes: result.data.notes,
  });
}
