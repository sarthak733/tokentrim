"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, AlertTriangle, CheckCircle2, ExternalLink, Loader2, Mail, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  MONTHLY_SPEND_BANDS,
  MONTHLY_SPEND_BAND_LABELS,
  type LeadIntent,
  type MonthlySpendBand,
  type Workload,
} from "@/lib/schema";

interface LeadCaptureCardProps {
  workload: Workload;
  selectedIntent: LeadIntent;
  onIntentChange: (intent: LeadIntent) => void;
}

interface SaveSuccessState {
  reportId: string;
  reportUrl: string;
  intent: LeadIntent;
  emailStatus: "sent" | "failed" | "skipped";
  message: string;
}

const INTENT_COPY: Record<
  LeadIntent,
  {
    heading: string;
    description: string;
    submitLabel: string;
    submittingLabel: string;
  }
> = {
  report_email: {
    heading: "Save & email this report",
    description:
      "Get a permanent link to your cost breakdown. Your public report link strips your email, company name, custom workload labels, and AI notes — workloads appear as Workload 1, Workload 2, etc.",
    submitLabel: "Email me this report",
    submittingLabel: "Saving report...",
  },
  price_drop_alert: {
    heading: "Tell me when prices drop",
    description:
      "Save your email and anonymized stack snapshot. Automatic price-drop alerts aren't live yet — we won't promise real-time monitoring, and we'll only reach out if we ship it.",
    submitLabel: "Save my email",
    submittingLabel: "Saving signup...",
  },
  meterline_call: {
    heading: "Request a call with Meterline",
    description:
      "We'll record your call request alongside your anonymized report so the team can review your volumes and pricing levers. Same validation and rate limits apply.",
    submitLabel: "Request a call with Meterline",
    submittingLabel: "Submitting request...",
  },
};

const inputBaseClass =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/25";

export function LeadCaptureCard({
  workload,
  selectedIntent,
  onIntentChange,
}: LeadCaptureCardProps) {
  const [email, setEmail] = React.useState("");
  const [companyName, setCompanyName] = React.useState("");
  const [role, setRole] = React.useState("");
  const [monthlySpendBand, setMonthlySpendBand] = React.useState<
    MonthlySpendBand | ""
  >("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState<SaveSuccessState | null>(null);
  const copy = INTENT_COPY[selectedIntent];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          companyName: companyName.trim() || undefined,
          role: role.trim() || undefined,
          monthlySpendBand: monthlySpendBand || undefined,
          intent: selectedIntent,
          workload,
        }),
      });

      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok || !payload || typeof payload !== "object") {
        const msg =
          payload &&
          typeof payload === "object" &&
          typeof (payload as { error?: unknown }).error === "string"
            ? (payload as { error: string }).error
            : "Could not save your report right now. Please try again.";
        setErrorMessage(msg);
        return;
      }

      const data = payload as {
        reportId: string;
        reportUrl: string;
        intent: LeadIntent;
        emailStatus: "sent" | "failed" | "skipped";
        message: string;
      };
      setSaved(data);
    } catch {
      setErrorMessage(
        "Could not reach the server to save your report. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="save-report"
      aria-labelledby="save-report-heading"
      className="scroll-mt-6 rounded-xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6"
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {selectedIntent === "meterline_call" ? (
              <PhoneCall className="h-4 w-4 text-savings" aria-hidden="true" />
            ) : selectedIntent === "price_drop_alert" ? (
              <Bell className="h-4 w-4 text-savings" aria-hidden="true" />
            ) : (
              <Mail className="h-4 w-4 text-savings" aria-hidden="true" />
            )}
            <h3
              id="save-report-heading"
              className="text-base font-semibold text-foreground"
            >
              {copy.heading}
            </h3>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Action type">
            {(
              [
                ["report_email", "Save report"],
                ["price_drop_alert", "Price-drop signup"],
                ["meterline_call", "Request call"],
              ] as const
            ).map(([intentKey, label]) => (
              <button
                key={intentKey}
                type="button"
                onClick={() => {
                  onIntentChange(intentKey);
                  setSaved(null);
                  setErrorMessage(null);
                }}
                aria-pressed={selectedIntent === intentKey}
                className={
                  selectedIntent === intentKey
                    ? "cursor-pointer rounded-full border border-foreground bg-foreground px-2.5 py-1 text-[11px] font-medium text-primary-foreground"
                    : "cursor-pointer rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {copy.description}
        </p>
      </div>

      {saved ? (
        <div
          role="status"
          className={
            saved.emailStatus === "sent"
              ? "mt-4 rounded-lg border border-savings-border bg-savings-soft px-4 py-4 text-sm text-foreground"
              : "mt-4 rounded-lg border border-warning-border bg-warning-soft px-4 py-4 text-sm text-warning"
          }
        >
          <div className="flex items-start gap-2.5">
            {saved.emailStatus === "sent" ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-savings"
                aria-hidden="true"
              />
            ) : (
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
            )}
            <div className="space-y-2">
              <p className="font-medium">{saved.message}</p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={`/r/${saved.reportId}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  Open report link
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <span className="break-all font-mono text-xs text-muted-foreground">
                  {saved.reportUrl}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSaved(null)}
                className="text-xs font-medium underline underline-offset-2 opacity-80 hover:opacity-100"
              >
                Save another version
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lead-email"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Work email <span className="text-danger">*</span>
              </label>
              <input
                id="lead-email"
                type="email"
                required
                autoComplete="email"
                maxLength={320}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className={inputBaseClass}
              />
            </div>

            <div>
              <label
                htmlFor="lead-company"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Company <span className="text-muted-foreground">(optional)</span>
              </label>
              <input
                id="lead-company"
                type="text"
                autoComplete="organization"
                maxLength={120}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme Inc."
                className={inputBaseClass}
              />
            </div>

            <div>
              <label
                htmlFor="lead-role"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Role <span className="text-muted-foreground">(optional)</span>
              </label>
              <input
                id="lead-role"
                type="text"
                autoComplete="organization-title"
                maxLength={120}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Engineering Lead"
                className={inputBaseClass}
              />
            </div>

            <div>
              <label
                htmlFor="lead-spend-band"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Monthly LLM spend{" "}
                <span className="text-muted-foreground">(optional)</span>
              </label>
              <select
                id="lead-spend-band"
                value={monthlySpendBand}
                onChange={(e) =>
                  setMonthlySpendBand(e.target.value as MonthlySpendBand | "")
                }
                className={inputBaseClass}
              >
                <option value="">Prefer not to say</option>
                {MONTHLY_SPEND_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {MONTHLY_SPEND_BAND_LABELS[band]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {errorMessage && (
            <p role="alert" className="text-xs font-medium text-danger">
              {errorMessage}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-muted-foreground">
              Costs are recomputed deterministically on the server when saved.
            </p>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  {copy.submittingLabel}
                </>
              ) : (
                copy.submitLabel
              )}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
