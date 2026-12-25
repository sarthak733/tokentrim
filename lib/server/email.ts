/**
 * Server-only transactional email sender using Resend.
 * Never throws: returns an honest status so the caller always preserves the lead.
 */

import { Resend } from "resend";
import { APP_CONFIG } from "@/lib/config";
import { formatUsd } from "@/lib/defaults";
import type { LeadIntent } from "@/lib/schema";
import { getServerEnv } from "@/lib/server/env";

export type EmailSendResult =
  | { status: "sent" }
  | { status: "skipped"; error: string }
  | { status: "failed"; error: string };

export async function sendReportLinkEmail(params: {
  toEmail: string;
  reportUrl: string;
  currentMonthlyUsd: number;
  annualSavingsUsd: number;
  intent?: LeadIntent;
}): Promise<EmailSendResult> {
  const env = getServerEnv();
  if (!env.resendApiKey || !env.resendFromEmail) {
    return {
      status: "skipped",
      error: "Email delivery is not configured yet.",
    };
  }

  const intent = params.intent ?? "report_email";
  const subject =
    intent === "meterline_call"
      ? `Your ${APP_CONFIG.name} call request & cost report (${formatUsd(params.annualSavingsUsd)}/yr potential savings)`
      : intent === "price_drop_alert"
        ? `Your ${APP_CONFIG.name} stack snapshot is saved`
        : `Your ${APP_CONFIG.name} LLM cost report (${formatUsd(params.annualSavingsUsd)}/yr potential savings)`;

  const introText =
    intent === "meterline_call"
      ? `We recorded your request for a call with ${APP_CONFIG.parentBrand}. Here is your saved report link:`
      : intent === "price_drop_alert"
        ? `We saved your email and stack snapshot. Note: automatic price-drop alerts are not live yet — we'll only reach out if we launch monitoring for your stack. Here is your saved report link:`
        : `Your saved ${APP_CONFIG.name} report is ready:`;

  try {
    const resend = new Resend(env.resendApiKey);
    const text = [
      introText,
      params.reportUrl,
      "",
      `Current monthly spend: ${formatUsd(params.currentMonthlyUsd)}`,
      `Estimated annual lever savings: ${formatUsd(params.annualSavingsUsd)}`,
      "",
      "Note: Your public report link strips your email, company name, and custom workload labels.",
      "",
      `— ${APP_CONFIG.name} (built for ${APP_CONFIG.parentBrand})`,
    ].join("\n");

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.5; color: #0f172a; max-width: 560px; margin: 0 auto;">
        <h2 style="margin-bottom: 8px;">Your ${APP_CONFIG.name} report is saved</h2>
        <p style="margin-top: 0; color: #475569;">${introText}</p>
        <p style="color: #475569;">
          Current monthly spend: <strong>${formatUsd(params.currentMonthlyUsd)}</strong><br/>
          Estimated annual lever savings: <strong style="color: #047857;">${formatUsd(params.annualSavingsUsd)}</strong>
        </p>
        <p style="margin: 24px 0;">
          <a href="${params.reportUrl}" style="background: #0f172a; color: #ffffff; padding: 12px 20px; border-radius: 6px; text-decoration: none; font-weight: 600;">
            Open saved report
          </a>
        </p>
        <p style="font-size: 13px; color: #64748b;">
          Or copy this link: ${params.reportUrl}
        </p>
        <p style="font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 12px; margin-top: 24px;">
          Your public report link strips your email, company name, and custom workload labels.
        </p>
      </div>
    `.trim();

    const { error } = await resend.emails.send({
      from: env.resendFromEmail,
      to: params.toEmail,
      subject,
      text,
      html,
    });

    if (error) {
      return {
        status: "failed",
        error: error.message.slice(0, 280),
      };
    }

    return { status: "sent" };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected email delivery error.";
    return {
      status: "failed",
      error: message.slice(0, 280),
    };
  }
}
