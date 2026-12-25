"use client";

import * as React from "react";
import { ArrowDown } from "lucide-react";
import { IntakePanel } from "@/components/intake-panel";
import { LeadCaptureCard } from "@/components/lead-capture-card";
import { ResultsView } from "@/components/results-view";
import {
  WorkloadForm,
  buildFieldErrorMap,
  type FieldErrorMap,
} from "@/components/workload-form";
import { APP_CONFIG } from "@/lib/config";
import {
  createBlankLineDraft,
  createExampleDraftLines,
  draftsToWorkloadInput,
  formatExactUsd,
  formatUsd,
  type WorkloadLineDraft,
} from "@/lib/defaults";
import { analyzeWorkload } from "@/lib/engine";
import { workloadSchema, type LeadIntent } from "@/lib/schema";
import {
  WORKLOAD_STORAGE_KEY,
  clearWorkloadDraft,
  loadWorkloadDraft,
  saveWorkloadDraft,
} from "@/lib/storage";
import type { PersistedDraftState } from "@/lib/defaults";

let nextCustomLineSeq = 1;

function createUniqueBlankId(): string {
  const id = `line-${Date.now().toString(36)}-${nextCustomLineSeq}`;
  nextCustomLineSeq += 1;
  return id;
}

const SERVER_DRAFT_SNAPSHOT: PersistedDraftState = {
  lines: createExampleDraftLines(),
  isExample: true,
};

let clientDraftCache: PersistedDraftState | null = null;
const draftListeners = new Set<() => void>();

function notifyDraftListeners(): void {
  for (const listener of draftListeners) listener();
}

function getClientDraftSnapshot(): PersistedDraftState {
  if (clientDraftCache === null) {
    clientDraftCache = loadWorkloadDraft() ?? SERVER_DRAFT_SNAPSHOT;
  }
  return clientDraftCache;
}

function getServerDraftSnapshot(): PersistedDraftState {
  return SERVER_DRAFT_SNAPSHOT;
}

function subscribeToDraft(callback: () => void): () => void {
  draftListeners.add(callback);
  function handleStorage(event: StorageEvent) {
    if (event.key === WORKLOAD_STORAGE_KEY || event.key === null) {
      clientDraftCache = loadWorkloadDraft() ?? SERVER_DRAFT_SNAPSHOT;
      callback();
    }
  }
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    draftListeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function setPersistedDraft(next: PersistedDraftState): void {
  clientDraftCache = next;
  saveWorkloadDraft(next);
  notifyDraftListeners();
}

function resetPersistedDraft(): void {
  clearWorkloadDraft();
  clientDraftCache = SERVER_DRAFT_SNAPSHOT;
  notifyDraftListeners();
}

export function OptimizerApp({ aiEnabled = false }: { aiEnabled?: boolean }) {
  // Hydration-safe external store: SSR always receives SERVER_DRAFT_SNAPSHOT,
  // then client smoothly switches to localStorage after hydration without setState-in-effect.
  const draftState = React.useSyncExternalStore(
    subscribeToDraft,
    getClientDraftSnapshot,
    getServerDraftSnapshot,
  );
  const { lines, isExample } = draftState;
  const [selectedLeadIntent, setSelectedLeadIntent] =
    React.useState<LeadIntent>("report_email");

  function handleSelectLeadIntent(intent: LeadIntent) {
    setSelectedLeadIntent(intent);
    if (typeof document !== "undefined") {
      const el = document.getElementById("save-report");
      el?.scrollIntoView({ behavior: "smooth" });
      window.setTimeout(() => {
        document.getElementById("lead-email")?.focus({ preventScroll: true });
      }, 250);
    }
  }

  const parsed = React.useMemo(
    () => workloadSchema.safeParse(draftsToWorkloadInput(lines)),
    [lines],
  );

  const fieldErrors: FieldErrorMap = React.useMemo(
    () => (parsed.success ? {} : buildFieldErrorMap(parsed.error.issues)),
    [parsed],
  );

  const result = React.useMemo(
    () => (parsed.success ? analyzeWorkload(parsed.data) : null),
    [parsed],
  );

  function handleUpdateLine(index: number, patch: Partial<WorkloadLineDraft>) {
    const current = getClientDraftSnapshot();
    setPersistedDraft({
      isExample: false,
      lines: current.lines.map((line, i) =>
        i === index ? { ...line, ...patch } : line,
      ),
    });
  }

  function handleAddLine() {
    const current = getClientDraftSnapshot();
    if (current.lines.length >= 20) return;
    setPersistedDraft({
      isExample: false,
      lines: [...current.lines, createBlankLineDraft(createUniqueBlankId())],
    });
  }

  function handleRemoveLine(index: number) {
    const current = getClientDraftSnapshot();
    if (current.lines.length <= 1) return;
    setPersistedDraft({
      isExample: false,
      lines: current.lines.filter((_, i) => i !== index),
    });
  }

  function handleStartOwn() {
    setPersistedDraft({
      isExample: false,
      lines: [createBlankLineDraft(createUniqueBlankId())],
    });
  }

  function handleResetExample() {
    resetPersistedDraft();
  }

  function handleConfirmIntakeLines(confirmedLines: WorkloadLineDraft[]) {
    setPersistedDraft({
      isExample: false,
      lines: confirmedLines,
    });
    if (typeof document !== "undefined") {
      document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Compact Top Header */}
      <header className="border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="text-base font-semibold tracking-tight text-foreground">
              {APP_CONFIG.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              Built for {APP_CONFIG.parentBrand}
            </p>
          </div>
          <a
            href="#results"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/25"
          >
            Jump to breakdown
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
        {/* Hero + Above-the-Fold Headline Strip */}
        <section className="space-y-5" aria-label="Savings summary">
          <div className="max-w-2xl space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Find out what your LLM workload could cost instead.
            </h1>
            <p className="text-sm text-muted-foreground sm:text-base">
              Deterministic cost math using verified official rates from six
              providers — no guessing, no double-counted levers.
            </p>
          </div>

          {/* Visible headline numbers high on mobile & desktop */}
          {result ? (
            <div className="rounded-xl border border-border bg-surface p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {isExample ? "Example summary" : "Live summary"}
                  </span>
                  {isExample && (
                    <span className="inline-flex items-center rounded-full border border-warning-border bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning">
                      Example
                    </span>
                  )}
                </div>
                <a
                  href="#results"
                  className="text-xs font-medium text-savings underline decoration-savings-border underline-offset-4 hover:opacity-80"
                >
                  Full breakdown &amp; chart ↓
                </a>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Current / mo
                  </p>
                  <p className="mt-0.5 text-2xl font-semibold text-foreground tabular-nums">
                    {formatUsd(result.currentMonthlyUsd)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Optimised / mo
                  </p>
                  <p className="mt-0.5 text-2xl font-semibold text-foreground tabular-nums">
                    {formatUsd(result.optimisedMonthlyUsd)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-savings">
                    Annual savings
                  </p>
                  <p className="mt-0.5 text-2xl font-semibold text-savings tabular-nums">
                    {formatUsd(result.annualSavingsUsd)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Lever savings × 12 ({formatExactUsd(result.totalLeverSavingsUsd)}
                    /mo), excl. Meterline 20%
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-surface px-5 py-4 text-sm text-muted-foreground">
              Complete the highlighted workload fields below to calculate your
              spend, savings, and verdict.
            </div>
          )}
        </section>

        {/* Plain-English AI Intake (optional; calculates nothing until confirmed) */}
        <IntakePanel
          aiEnabled={aiEnabled}
          onConfirmLines={handleConfirmIntakeLines}
        />

        {/* Workload Form */}
        <WorkloadForm
          lines={lines}
          isExample={isExample}
          fieldErrors={fieldErrors}
          onUpdateLine={handleUpdateLine}
          onAddLine={handleAddLine}
          onRemoveLine={handleRemoveLine}
          onStartOwn={handleStartOwn}
          onResetExample={handleResetExample}
        />

        {/* Full Results (hidden with neutral prompt when blank/invalid) */}
        {result && parsed.success ? (
          <>
            <ResultsView
              result={result}
              workloadLines={parsed.data.lines}
              isExample={isExample}
              onSelectLeadIntent={handleSelectLeadIntent}
            />
            {!isExample && (
              <LeadCaptureCard
                workload={parsed.data}
                selectedIntent={selectedLeadIntent}
                onIntentChange={setSelectedLeadIntent}
              />
            )}
          </>
        ) : (
          <section
            id="results"
            aria-labelledby="results-empty-heading"
            className="scroll-mt-6 rounded-xl border border-dashed border-border bg-surface p-6 text-center"
          >
            <h2
              id="results-empty-heading"
              className="text-base font-semibold text-foreground"
            >
              Waiting for valid workload inputs
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              No cost estimate or verdict is shown until every highlighted field
              above is filled with a valid value.
            </p>
          </section>
        )}
      </main>

      <footer className="mt-12 border-t border-border bg-surface py-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            {APP_CONFIG.name} — built for {APP_CONFIG.parentBrand}. Pricing
            verified 2026-12-23.
          </p>
          <p>
            No login required. Form inputs are saved in your browser. AI intake
            text is sent to Google Gemini, and saved reports are stored on our
            server.
          </p>
        </div>
      </footer>
    </div>
  );
}
