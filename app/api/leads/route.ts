import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { analyzeWorkload } from "@/lib/engine";
import { anonymizeForPublicReport } from "@/lib/public-report";
import { leadCaptureRequestSchema } from "@/lib/schema";
import { sendReportLinkEmail, type EmailSendResult } from "@/lib/server/email";
import { getServerEnv } from "@/lib/server/env";
import {
  RATE_LIMIT_RULES,
  checkRateLimit,
  getClientIp,
} from "@/lib/server/security";
import { getSupabaseAdmin } from "@/lib/server/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function generatePublicReportId(): string {
  return crypto.randomBytes(12).toString("base64url");
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const parsed = leadCaptureRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ?? "Check your form inputs and try again.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const env = getServerEnv();
  if (!supabase || !env.rateLimitSalt) {
    return NextResponse.json(
      {
        error:
          "Report storage is not configured yet. Please try again once Supabase and RATE_LIMIT_SALT are set.",
      },
      { status: 503 },
    );
  }

  // 1. Atomic per-IP rate limit
  const ip = getClientIp(request.headers);
  const ipLimit = await checkRateLimit({
    kind: "ip",
    rawValue: ip,
    endpoint: RATE_LIMIT_RULES.leadsPerIp.endpoint,
    limit: RATE_LIMIT_RULES.leadsPerIp.limit,
    windowSeconds: RATE_LIMIT_RULES.leadsPerIp.windowSeconds,
  });
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        error:
          ipLimit.reason === "unavailable"
            ? "Could not verify rate limits right now. Please try again shortly."
            : "Too many report submissions from your network. Please wait an hour and try again.",
      },
      { status: ipLimit.reason === "unavailable" ? 503 : 429 },
    );
  }

  // 2. Atomic per-email rate limit (hashed, prevents inbox bombing)
  const emailLimit = await checkRateLimit({
    kind: "email",
    rawValue: parsed.data.email,
    endpoint: RATE_LIMIT_RULES.leadsPerEmail.endpoint,
    limit: RATE_LIMIT_RULES.leadsPerEmail.limit,
    windowSeconds: RATE_LIMIT_RULES.leadsPerEmail.windowSeconds,
  });
  if (!emailLimit.allowed) {
    return NextResponse.json(
      {
        error:
          emailLimit.reason === "unavailable"
            ? "Could not verify rate limits right now. Please try again shortly."
            : "Too many reports have been sent to this email address in the past 24 hours.",
      },
      { status: emailLimit.reason === "unavailable" ? 503 : 429 },
    );
  }

  // 3. Always recompute results deterministically on the server (ignore client totals)
  const serverResult = analyzeWorkload(parsed.data.workload);

  // 4. Anonymize public report (replace labels with "Workload 1", "Workload 2", ...; drop PII & AI notes)
  const publicReport = anonymizeForPublicReport(
    parsed.data.workload,
    serverResult,
  );
  const reportId = generatePublicReportId();
  const reportUrl = `${env.siteUrl}/r/${reportId}`;

  const { error: reportError } = await supabase.from("reports").insert({
    id: reportId,
    workload_json: publicReport.workload,
    results_json: publicReport.result,
    pricing_checked_date: "2026-12-23",
  });

  if (reportError) {
    return NextResponse.json(
      { error: "Failed to save your report. Please try again." },
      { status: 500 },
    );
  }

  // 5. Persist lead BEFORE sending email so a Resend outage never drops the lead
  const intent = parsed.data.intent;
  const { data: leadRow, error: leadError } = await supabase
    .from("leads")
    .insert({
      report_id: reportId,
      email: parsed.data.email.toLowerCase(),
      company_name: parsed.data.companyName ?? null,
      role: parsed.data.role ?? null,
      monthly_spend_band: parsed.data.monthlySpendBand ?? null,
      intent,
      email_status: "pending",
    })
    .select("id")
    .single();

  if (leadError || !leadRow) {
    return NextResponse.json(
      { error: "Report saved, but failed to record your details. Please try again." },
      { status: 500 },
    );
  }

  // 6. Send transactional email via Resend
  const emailResult: EmailSendResult = await sendReportLinkEmail({
    toEmail: parsed.data.email,
    reportUrl,
    currentMonthlyUsd: serverResult.currentMonthlyUsd,
    annualSavingsUsd: serverResult.annualSavingsUsd,
    intent,
  });

  await supabase
    .from("leads")
    .update({
      email_status: emailResult.status,
      email_error: emailResult.status === "sent" ? null : emailResult.error,
    })
    .eq("id", leadRow.id);

  const actionLabel =
    intent === "meterline_call"
      ? "Call request and report saved"
      : intent === "price_drop_alert"
        ? "Email and stack snapshot saved"
        : "Report saved";

  const alertCaveat =
    intent === "price_drop_alert"
      ? " Automatic price-drop alerts aren't live yet — we'll only reach out if we ship monitoring for your stack."
      : "";

  const message =
    emailResult.status === "sent"
      ? `${actionLabel} and emailed to ${parsed.data.email}.${alertCaveat}`
      : emailResult.status === "failed"
        ? `${actionLabel}, but we couldn't send the email right now. Use the link below to open your report anytime.${alertCaveat}`
        : `${actionLabel}. Email delivery is not configured yet, so use the link below to open your report anytime.${alertCaveat}`;

  return NextResponse.json({
    ok: true,
    reportId,
    reportUrl,
    intent,
    emailStatus: emailResult.status,
    message,
  });
}
