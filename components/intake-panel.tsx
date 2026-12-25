"use client";

import * as React from "react";
import { AlertTriangle, Check, Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PROVIDER_OPTIONS,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
  draftsToWorkloadInput,
  getModelsForProvider,
  type WorkloadLineDraft,
} from "@/lib/defaults";
import {
  MAX_INTAKE_DESCRIPTION_CHARS,
  catalogWorkloadSchema,
  type InferredFieldName,
  type IntakeLine,
} from "@/lib/schema";
import {
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type QualityRequirement,
  type TaskType,
} from "@/lib/tiers";
import { cn } from "@/lib/utils";

interface StagedLine {
  draft: WorkloadLineDraft;
  inferred: Set<InferredFieldName>;
  volumeNote: string;
}

interface IntakePanelProps {
  aiEnabled: boolean;
  onConfirmLines: (lines: WorkloadLineDraft[]) => void;
}

const inputBaseClass =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/25";

function InferredBadge() {
  return (
    <span className="inline-flex items-center rounded border border-warning-border bg-warning-soft px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-warning">
      Inferred
    </span>
  );
}

function intakeLineToStaged(line: IntakeLine, idx: number): StagedLine {
  return {
    draft: {
      id: `intake-${Date.now().toString(36)}-${idx + 1}`,
      label: line.label,
      provider: line.provider,
      modelId: line.modelId,
      requestsPerMonth: String(line.requestsPerMonth),
      avgInputTokens: String(line.avgInputTokens),
      avgOutputTokens: String(line.avgOutputTokens),
      taskType: line.taskType,
      qualityRequirement: line.qualityRequirement,
      repeatedPrefixPercent: String(Math.round(line.repeatedPrefixShare * 100)),
      batchablePercent: String(Math.round(line.batchableShare * 100)),
    },
    inferred: new Set<InferredFieldName>(line.inferredFields),
    volumeNote: line.volumeNote ?? "",
  };
}

export function IntakePanel({ aiEnabled, onConfirmLines }: IntakePanelProps) {
  const [description, setDescription] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [stagedLines, setStagedLines] = React.useState<StagedLine[] | null>(
    null,
  );
  const [aiNotes, setAiNotes] = React.useState<string[]>([]);
  const [confirmError, setConfirmError] = React.useState<string | null>(null);

  const charCount = description.length;
  const overLimit = charCount > MAX_INTAKE_DESCRIPTION_CHARS;

  async function handleExtract(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setConfirmError(null);

    const trimmed = description.trim();
    if (!trimmed) {
      setErrorMessage(
        "Describe your LLM workload first, or fill in the manual form below.",
      );
      return;
    }
    if (trimmed.length > MAX_INTAKE_DESCRIPTION_CHARS) {
      setErrorMessage(
        `Please shorten your description to ${MAX_INTAKE_DESCRIPTION_CHARS.toLocaleString()} characters or fewer.`,
      );
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: trimmed }),
      });

      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok || !payload || typeof payload !== "object") {
        const msg =
          payload &&
          typeof payload === "object" &&
          typeof (payload as { error?: unknown }).error === "string"
            ? (payload as { error: string }).error
            : "AI extraction failed. Please use the manual form below.";
        setErrorMessage(msg);
        return;
      }

      const data = payload as {
        ok?: unknown;
        lines?: unknown;
        notes?: unknown;
      };
      if (data.ok !== true || !Array.isArray(data.lines) || data.lines.length === 0) {
        setErrorMessage(
          "AI extraction returned no usable workload lines. Please use the manual form below.",
        );
        return;
      }

      const staged = (data.lines as IntakeLine[]).map(intakeLineToStaged);
      setStagedLines(staged);
      setAiNotes(
        Array.isArray(data.notes)
          ? data.notes.filter((n): n is string => typeof n === "string")
          : [],
      );
    } catch {
      setErrorMessage(
        "Could not reach the AI extraction service. Please use the manual form below.",
      );
    } finally {
      setLoading(false);
    }
  }

  function updateStagedField(
    index: number,
    patch: Partial<WorkloadLineDraft>,
    clearedInferred: InferredFieldName[],
  ) {
    setConfirmError(null);
    setStagedLines((prev) => {
      if (!prev) return prev;
      return prev.map((item, i) => {
        if (i !== index) return item;
        const nextInferred = new Set(item.inferred);
        for (const f of clearedInferred) nextInferred.delete(f);
        return {
          draft: { ...item.draft, ...patch },
          inferred: nextInferred,
          volumeNote: clearedInferred.includes("requestsPerMonth")
            ? ""
            : item.volumeNote,
        };
      });
    });
  }

  function removeStagedLine(index: number) {
    setConfirmError(null);
    setStagedLines((prev) => {
      if (!prev || prev.length <= 1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  }

  function handleConfirm() {
    if (!stagedLines) return;
    setConfirmError(null);

    const drafts = stagedLines.map((s) => s.draft);
    const parsed = catalogWorkloadSchema.safeParse(draftsToWorkloadInput(drafts));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setConfirmError(
        issue
          ? `Please fix line inputs before calculating: ${issue.message}`
          : "Please fix invalid fields before confirming.",
      );
      return;
    }

    onConfirmLines(drafts);
    setStagedLines(null);
    setAiNotes([]);
    setDescription("");
  }

  function handleDiscard() {
    setStagedLines(null);
    setAiNotes([]);
    setConfirmError(null);
  }

  return (
    <section
      aria-labelledby="intake-heading"
      className="rounded-xl border border-border bg-surface p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles
              className="h-4 w-4 text-savings"
              aria-hidden="true"
            />
            <h2
              id="intake-heading"
              className="text-base font-semibold tracking-tight text-foreground"
            >
              Describe your workload in plain English
            </h2>
            <span className="inline-flex items-center rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              Optional · AI-assisted
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Paste a rough description to pre-fill workload lines. You review and
            edit every field before any cost is calculated. Cost math itself is
            100% deterministic code.
          </p>
        </div>
      </div>

      {!aiEnabled ? (
        <div
          role="status"
          className="mt-3 rounded-lg border border-warning-border bg-warning-soft px-4 py-3 text-xs text-warning"
        >
          <strong>AI intake is currently turned off.</strong> TokenTrim works
          fully without it — enter your workload in the{" "}
          <a href="#workload" className="font-semibold underline underline-offset-2">
            manual form below
          </a>
          .
        </div>
      ) : (
        <form onSubmit={handleExtract} className="mt-3 space-y-3">
          <div>
            <label htmlFor="plain-english-intake" className="sr-only">
              Describe your LLM workload in plain English
            </label>
            <textarea
              id="plain-english-intake"
              rows={3}
              maxLength={MAX_INTAKE_DESCRIPTION_CHARS}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder='Example: "We run a support bot on GPT-4-class models, about 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets on Claude Opus."'
              className={cn(
                inputBaseClass,
                "resize-y leading-relaxed",
                overLimit && "border-danger bg-danger-soft/40",
              )}
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span
                className={cn(
                  "tabular-nums",
                  overLimit ? "font-medium text-danger" : "text-muted-foreground",
                )}
              >
                {charCount.toLocaleString()} /{" "}
                {MAX_INTAKE_DESCRIPTION_CHARS.toLocaleString()} characters
              </span>

              <Button
                type="submit"
                size="sm"
                disabled={loading || overLimit || description.trim().length === 0}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Extracting...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Extract workload
                  </>
                )}
              </Button>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-warning-border bg-warning-soft px-4 py-3 text-xs text-warning"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-medium">{errorMessage}</p>
                <p className="mt-0.5 opacity-90">
                  Your existing workload form and results were not changed.{" "}
                  <a
                    href="#workload"
                    className="font-semibold underline underline-offset-2"
                  >
                    Continue with the manual form ↓
                  </a>
                </p>
              </div>
            </div>
          )}
        </form>
      )}

      {/* Staging Review Panel — NOTHING is calculated until the user confirms */}
      {stagedLines && (
        <div
          aria-labelledby="staging-heading"
          className="mt-5 space-y-4 rounded-xl border-2 border-savings-border bg-savings-soft/35 p-4 sm:p-5"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <h3
                id="staging-heading"
                className="text-sm font-semibold text-foreground"
              >
                Review extracted workload ({stagedLines.length}{" "}
                {stagedLines.length === 1 ? "line" : "lines"})
              </h3>
              <p className="text-xs text-muted-foreground">
                Nothing has been calculated yet. Fields marked{" "}
                <span className="font-semibold text-warning">Inferred</span>{" "}
                were estimated or defaulted — edit any value before confirming.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleDiscard}
              className="shrink-0 text-muted-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Discard
            </Button>
          </div>

          {aiNotes.length > 0 && (
            <ul className="space-y-1 rounded-lg border border-warning-border bg-warning-soft px-3.5 py-2.5 text-xs text-warning">
              {aiNotes.map((note) => (
                <li key={note}>• {note}</li>
              ))}
            </ul>
          )}

          <div className="space-y-3">
            {stagedLines.map((item, idx) => {
              const { draft, inferred } = item;
              const models = getModelsForProvider(draft.provider);
              const prefix = `staged-${idx}`;

              return (
                <fieldset
                  key={draft.id}
                  className="rounded-lg border border-border bg-surface p-3.5 sm:p-4"
                >
                  <legend className="sr-only">
                    Extracted line {idx + 1}
                  </legend>

                  <div className="mb-3 flex items-center justify-between gap-2 border-b border-border/70 pb-2">
                    <span className="text-xs font-semibold text-foreground">
                      Extracted line {idx + 1}
                    </span>
                    {stagedLines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeStagedLine(idx)}
                        className="text-xs font-medium text-muted-foreground hover:text-danger"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-1">
                        <label
                          htmlFor={`${prefix}-label`}
                          className="text-xs font-medium text-foreground"
                        >
                          Name (private only)
                        </label>
                        {inferred.has("label") && <InferredBadge />}
                      </div>
                      <input
                        id={`${prefix}-label`}
                        type="text"
                        maxLength={120}
                        value={draft.label}
                        onChange={(e) =>
                          updateStagedField(
                            idx,
                            { label: e.target.value },
                            ["label"],
                          )
                        }
                        className={inputBaseClass}
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-1">
                        <label
                          htmlFor={`${prefix}-provider`}
                          className="text-xs font-medium text-foreground"
                        >
                          Provider
                        </label>
                        {inferred.has("provider") && <InferredBadge />}
                      </div>
                      <select
                        id={`${prefix}-provider`}
                        value={draft.provider}
                        onChange={(e) => {
                          const nextProvider = e.target.value;
                          const nextModels = getModelsForProvider(nextProvider);
                          updateStagedField(
                            idx,
                            {
                              provider: nextProvider,
                              modelId: nextModels[0]?.id ?? "",
                            },
                            ["provider", "modelId"],
                          );
                        }}
                        className={inputBaseClass}
                      >
                        {PROVIDER_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-1">
                        <label
                          htmlFor={`${prefix}-model`}
                          className="text-xs font-medium text-foreground"
                        >
                          Model
                        </label>
                        {inferred.has("modelId") && <InferredBadge />}
                      </div>
                      <select
                        id={`${prefix}-model`}
                        value={draft.modelId}
                        onChange={(e) =>
                          updateStagedField(
                            idx,
                            { modelId: e.target.value },
                            ["modelId"],
                          )
                        }
                        className={inputBaseClass}
                      >
                        {models.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.displayName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-1">
                        <label
                          htmlFor={`${prefix}-requests`}
                          className="text-xs font-medium text-foreground"
                        >
                          Requests / month
                        </label>
                        {inferred.has("requestsPerMonth") && <InferredBadge />}
                      </div>
                      <input
                        id={`${prefix}-requests`}
                        type="number"
                        min={1}
                        step={1}
                        value={draft.requestsPerMonth}
                        onChange={(e) =>
                          updateStagedField(
                            idx,
                            { requestsPerMonth: e.target.value },
                            ["requestsPerMonth"],
                          )
                        }
                        aria-describedby={
                          item.volumeNote || inferred.has("requestsPerMonth")
                            ? `${prefix}-requests-note`
                            : undefined
                        }
                        className={cn(inputBaseClass, "tabular-nums")}
                      />
                      {(item.volumeNote || inferred.has("requestsPerMonth")) && (
                        <p
                          id={`${prefix}-requests-note`}
                          className="mt-1.5 rounded border border-warning-border bg-warning-soft px-2 py-1.5 text-[11px] leading-snug text-warning"
                        >
                          {item.volumeNote ||
                            "Inferred monthly volume — check whether this is per day/night, per week, or per month before confirming."}
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-1">
                        <label
                          htmlFor={`${prefix}-in`}
                          className="text-xs font-medium text-foreground"
                        >
                          Avg input tokens
                        </label>
                        {inferred.has("avgInputTokens") && <InferredBadge />}
                      </div>
                      <input
                        id={`${prefix}-in`}
                        type="number"
                        min={1}
                        step={1}
                        value={draft.avgInputTokens}
                        onChange={(e) =>
                          updateStagedField(
                            idx,
                            { avgInputTokens: e.target.value },
                            ["avgInputTokens"],
                          )
                        }
                        className={cn(inputBaseClass, "tabular-nums")}
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-1">
                        <label
                          htmlFor={`${prefix}-out`}
                          className="text-xs font-medium text-foreground"
                        >
                          Avg output tokens
                        </label>
                        {inferred.has("avgOutputTokens") && <InferredBadge />}
                      </div>
                      <input
                        id={`${prefix}-out`}
                        type="number"
                        min={1}
                        step={1}
                        value={draft.avgOutputTokens}
                        onChange={(e) =>
                          updateStagedField(
                            idx,
                            { avgOutputTokens: e.target.value },
                            ["avgOutputTokens"],
                          )
                        }
                        className={cn(inputBaseClass, "tabular-nums")}
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-1">
                        <label
                          htmlFor={`${prefix}-task`}
                          className="text-xs font-medium text-foreground"
                        >
                          Task type
                        </label>
                        {inferred.has("taskType") && <InferredBadge />}
                      </div>
                      <select
                        id={`${prefix}-task`}
                        value={draft.taskType}
                        onChange={(e) =>
                          updateStagedField(
                            idx,
                            { taskType: e.target.value as TaskType },
                            ["taskType"],
                          )
                        }
                        className={inputBaseClass}
                      >
                        {TASK_TYPES.map((task) => (
                          <option key={task} value={task}>
                            {TASK_TYPE_LABELS[task]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-1">
                        <label
                          htmlFor={`${prefix}-quality`}
                          className="text-xs font-medium text-foreground"
                        >
                          Quality requirement
                        </label>
                        {inferred.has("qualityRequirement") && (
                          <InferredBadge />
                        )}
                      </div>
                      <select
                        id={`${prefix}-quality`}
                        value={draft.qualityRequirement}
                        onChange={(e) =>
                          updateStagedField(
                            idx,
                            {
                              qualityRequirement: e.target
                                .value as QualityRequirement,
                            },
                            ["qualityRequirement"],
                          )
                        }
                        className={inputBaseClass}
                      >
                        {QUALITY_REQUIREMENTS.map((req) => (
                          <option key={req} value={req}>
                            {QUALITY_REQUIREMENT_LABELS[req]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <div className="mb-1 flex items-center justify-between gap-1">
                          <label
                            htmlFor={`${prefix}-repeat`}
                            className="text-xs font-medium text-foreground"
                          >
                            Repeat (%)
                          </label>
                          {inferred.has("repeatedPrefixShare") && (
                            <InferredBadge />
                          )}
                        </div>
                        <input
                          id={`${prefix}-repeat`}
                          type="number"
                          min={0}
                          max={100}
                          step={5}
                          value={draft.repeatedPrefixPercent}
                          onChange={(e) =>
                            updateStagedField(
                              idx,
                              { repeatedPrefixPercent: e.target.value },
                              ["repeatedPrefixShare"],
                            )
                          }
                          className={cn(inputBaseClass, "tabular-nums")}
                        />
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between gap-1">
                          <label
                            htmlFor={`${prefix}-batch`}
                            className="text-xs font-medium text-foreground"
                          >
                            24h wait (%)
                          </label>
                          {inferred.has("batchableShare") && <InferredBadge />}
                        </div>
                        <input
                          id={`${prefix}-batch`}
                          type="number"
                          min={0}
                          max={100}
                          step={5}
                          value={draft.batchablePercent}
                          onChange={(e) =>
                            updateStagedField(
                              idx,
                              { batchablePercent: e.target.value },
                              ["batchableShare"],
                            )
                          }
                          className={cn(inputBaseClass, "tabular-nums")}
                        />
                      </div>
                    </div>
                  </div>
                </fieldset>
              );
            })}
          </div>

          {confirmError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {confirmError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-savings-border/60 pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDiscard}
            >
              Discard
            </Button>
            <Button type="button" size="sm" onClick={handleConfirm}>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Confirm &amp; calculate
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
