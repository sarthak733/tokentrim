"use client";

import * as React from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PROVIDER_OPTIONS,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
  getModelsForProvider,
  type WorkloadLineDraft,
} from "@/lib/defaults";
import {
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type QualityRequirement,
  type TaskType,
} from "@/lib/tiers";
import { cn } from "@/lib/utils";

export type FieldErrorMap = Record<string, string>;

interface WorkloadFormProps {
  lines: WorkloadLineDraft[];
  isExample: boolean;
  fieldErrors: FieldErrorMap;
  onUpdateLine: (index: number, patch: Partial<WorkloadLineDraft>) => void;
  onAddLine: () => void;
  onRemoveLine: (index: number) => void;
  onStartOwn: () => void;
  onResetExample: () => void;
}

const inputBaseClass =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/25";

const inputErrorClass = "border-danger bg-danger-soft/40 focus-visible:ring-danger/30";

function getError(
  errors: FieldErrorMap,
  index: number,
  field: string,
): string | undefined {
  return errors[`${index}.${field}`];
}

function mapZodFieldToInput(zodField: string): string {
  if (zodField === "repeatedPrefixShare") return "repeatedPrefixPercent";
  if (zodField === "batchableShare") return "batchablePercent";
  return zodField;
}

export function buildFieldErrorMap(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
): FieldErrorMap {
  const map: FieldErrorMap = {};
  for (const issue of issues) {
    if (issue.path[0] === "lines" && typeof issue.path[1] === "number") {
      const idx = issue.path[1];
      const rawField = issue.path[2];
      if (typeof rawField === "string") {
        const key = `${idx}.${mapZodFieldToInput(rawField)}`;
        if (!map[key]) {
          map[key] = humanizeIssueMessage(rawField, issue.message);
        }
      }
    }
  }
  return map;
}

function humanizeIssueMessage(field: string, fallback: string): string {
  switch (field) {
    case "label":
      return "Add a short label (e.g., Support chat).";
    case "requestsPerMonth":
      return "Enter a whole number greater than 0.";
    case "avgInputTokens":
      return "Enter average input tokens (whole number > 0).";
    case "avgOutputTokens":
      return "Enter average output tokens (whole number > 0).";
    case "repeatedPrefixShare":
      return "Enter a percentage from 0 to 100.";
    case "batchableShare":
      return "Enter a percentage from 0 to 100.";
    case "provider":
      return "Select a provider.";
    case "modelId":
      return "Select a model.";
    default:
      return fallback;
  }
}

export function WorkloadForm({
  lines,
  isExample,
  fieldErrors,
  onUpdateLine,
  onAddLine,
  onRemoveLine,
  onStartOwn,
  onResetExample,
}: WorkloadFormProps) {
  return (
    <section
      id="workload"
      aria-labelledby="workload-heading"
      className="scroll-mt-6 space-y-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="workload-heading"
              className="text-xl font-semibold tracking-tight text-foreground"
            >
              Your LLM workload
            </h2>
            {isExample && (
              <span className="inline-flex items-center rounded-full border border-warning-border bg-warning-soft px-2.5 py-0.5 text-xs font-medium text-warning">
                Example data
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Add each production workload separately so the engine matches models
            to the right task and quality tier.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isExample ? (
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={onStartOwn}
            >
              Start with my own
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onResetExample}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {isExample && (
        <div className="rounded-lg border border-warning-border bg-warning-soft px-4 py-3 text-sm text-warning">
          Showing <strong>example data</strong> (a support chat and a nightly
          ticket-tagging job). Edit any field below or click{" "}
          <strong>Start with my own</strong> to clear it to one blank line.
        </div>
      )}

      <div className="space-y-4">
        {lines.map((line, index) => {
          const models = getModelsForProvider(line.provider);
          const prefix = `line-${index}`;

          const labelErr = getError(fieldErrors, index, "label");
          const providerErr = getError(fieldErrors, index, "provider");
          const modelErr = getError(fieldErrors, index, "modelId");
          const reqErr = getError(fieldErrors, index, "requestsPerMonth");
          const inErr = getError(fieldErrors, index, "avgInputTokens");
          const outErr = getError(fieldErrors, index, "avgOutputTokens");
          const repeatErr = getError(
            fieldErrors,
            index,
            "repeatedPrefixPercent",
          );
          const batchErr = getError(fieldErrors, index, "batchablePercent");

          return (
            <fieldset
              key={line.id}
              className="rounded-xl border border-border bg-surface p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5"
            >
              <legend className="sr-only">
                Workload line {index + 1}
                {line.label ? `: ${line.label}` : ""}
              </legend>

              <div className="mb-4 flex items-center justify-between gap-3 border-b border-border/80 pb-3">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground tabular-nums">
                    {index + 1}
                  </span>
                  <span className="text-sm font-semibold text-foreground">
                    {line.label.trim() || `Workload line ${index + 1}`}
                  </span>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onRemoveLine(index)}
                  disabled={lines.length <= 1}
                  aria-label={`Remove workload line ${index + 1}`}
                  className="text-muted-foreground hover:text-danger disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Remove</span>
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {/* Label */}
                <div className="sm:col-span-2 lg:col-span-1">
                  <label
                    htmlFor={`${prefix}-label`}
                    className="mb-1.5 block text-xs font-medium text-foreground"
                  >
                    Workload name
                  </label>
                  <input
                    id={`${prefix}-label`}
                    type="text"
                    value={line.label}
                    placeholder="e.g., Support chat"
                    maxLength={120}
                    onChange={(e) =>
                      onUpdateLine(index, { label: e.target.value })
                    }
                    aria-invalid={Boolean(labelErr)}
                    aria-describedby={labelErr ? `${prefix}-label-err` : undefined}
                    className={cn(inputBaseClass, labelErr && inputErrorClass)}
                  />
                  {labelErr && (
                    <p
                      id={`${prefix}-label-err`}
                      role="alert"
                      className="mt-1 text-xs font-medium text-danger"
                    >
                      {labelErr}
                    </p>
                  )}
                </div>

                {/* Provider */}
                <div>
                  <label
                    htmlFor={`${prefix}-provider`}
                    className="mb-1.5 block text-xs font-medium text-foreground"
                  >
                    Provider
                  </label>
                  <select
                    id={`${prefix}-provider`}
                    value={line.provider}
                    onChange={(e) => {
                      const nextProvider = e.target.value;
                      const nextModels = getModelsForProvider(nextProvider);
                      onUpdateLine(index, {
                        provider: nextProvider,
                        modelId: nextModels[0]?.id ?? "",
                      });
                    }}
                    aria-invalid={Boolean(providerErr)}
                    aria-describedby={
                      providerErr ? `${prefix}-provider-err` : undefined
                    }
                    className={cn(inputBaseClass, providerErr && inputErrorClass)}
                  >
                    {PROVIDER_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {providerErr && (
                    <p
                      id={`${prefix}-provider-err`}
                      role="alert"
                      className="mt-1 text-xs font-medium text-danger"
                    >
                      {providerErr}
                    </p>
                  )}
                </div>

                {/* Model */}
                <div>
                  <label
                    htmlFor={`${prefix}-model`}
                    className="mb-1.5 block text-xs font-medium text-foreground"
                  >
                    Current model
                  </label>
                  <select
                    id={`${prefix}-model`}
                    value={line.modelId}
                    onChange={(e) =>
                      onUpdateLine(index, { modelId: e.target.value })
                    }
                    aria-invalid={Boolean(modelErr)}
                    aria-describedby={modelErr ? `${prefix}-model-err` : undefined}
                    className={cn(inputBaseClass, modelErr && inputErrorClass)}
                  >
                    {models.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName}
                      </option>
                    ))}
                  </select>
                  {modelErr && (
                    <p
                      id={`${prefix}-model-err`}
                      role="alert"
                      className="mt-1 text-xs font-medium text-danger"
                    >
                      {modelErr}
                    </p>
                  )}
                </div>

                {/* Requests per month */}
                <div>
                  <label
                    htmlFor={`${prefix}-requests`}
                    className="mb-1.5 block text-xs font-medium text-foreground"
                  >
                    Requests / month
                  </label>
                  <input
                    id={`${prefix}-requests`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    value={line.requestsPerMonth}
                    placeholder="e.g., 40000"
                    onChange={(e) =>
                      onUpdateLine(index, { requestsPerMonth: e.target.value })
                    }
                    aria-invalid={Boolean(reqErr)}
                    aria-describedby={reqErr ? `${prefix}-requests-err` : undefined}
                    className={cn(
                      inputBaseClass,
                      "tabular-nums",
                      reqErr && inputErrorClass,
                    )}
                  />
                  {reqErr && (
                    <p
                      id={`${prefix}-requests-err`}
                      role="alert"
                      className="mt-1 text-xs font-medium text-danger"
                    >
                      {reqErr}
                    </p>
                  )}
                </div>

                {/* Avg input tokens */}
                <div>
                  <label
                    htmlFor={`${prefix}-input-tokens`}
                    className="mb-1.5 block text-xs font-medium text-foreground"
                  >
                    Avg input tokens / req
                  </label>
                  <input
                    id={`${prefix}-input-tokens`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    value={line.avgInputTokens}
                    placeholder="e.g., 1500"
                    onChange={(e) =>
                      onUpdateLine(index, { avgInputTokens: e.target.value })
                    }
                    aria-invalid={Boolean(inErr)}
                    aria-describedby={inErr ? `${prefix}-input-err` : undefined}
                    className={cn(
                      inputBaseClass,
                      "tabular-nums",
                      inErr && inputErrorClass,
                    )}
                  />
                  {inErr && (
                    <p
                      id={`${prefix}-input-err`}
                      role="alert"
                      className="mt-1 text-xs font-medium text-danger"
                    >
                      {inErr}
                    </p>
                  )}
                </div>

                {/* Avg output tokens */}
                <div>
                  <label
                    htmlFor={`${prefix}-output-tokens`}
                    className="mb-1.5 block text-xs font-medium text-foreground"
                  >
                    Avg output tokens / req
                  </label>
                  <input
                    id={`${prefix}-output-tokens`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    value={line.avgOutputTokens}
                    placeholder="e.g., 400"
                    onChange={(e) =>
                      onUpdateLine(index, { avgOutputTokens: e.target.value })
                    }
                    aria-invalid={Boolean(outErr)}
                    aria-describedby={outErr ? `${prefix}-output-err` : undefined}
                    className={cn(
                      inputBaseClass,
                      "tabular-nums",
                      outErr && inputErrorClass,
                    )}
                  />
                  {outErr && (
                    <p
                      id={`${prefix}-output-err`}
                      role="alert"
                      className="mt-1 text-xs font-medium text-danger"
                    >
                      {outErr}
                    </p>
                  )}
                </div>

                {/* Task type */}
                <div>
                  <label
                    htmlFor={`${prefix}-task`}
                    className="mb-1.5 block text-xs font-medium text-foreground"
                  >
                    Task type
                  </label>
                  <select
                    id={`${prefix}-task`}
                    value={line.taskType}
                    onChange={(e) =>
                      onUpdateLine(index, {
                        taskType: e.target.value as TaskType,
                      })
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

                {/* Quality requirement */}
                <div>
                  <label
                    htmlFor={`${prefix}-quality`}
                    className="mb-1.5 block text-xs font-medium text-foreground"
                  >
                    Quality requirement
                  </label>
                  <select
                    id={`${prefix}-quality`}
                    value={line.qualityRequirement}
                    onChange={(e) =>
                      onUpdateLine(index, {
                        qualityRequirement: e.target
                          .value as QualityRequirement,
                      })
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

                {/* Repeated prefix & batchable shares */}
                <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-1">
                  <div>
                    <label
                      htmlFor={`${prefix}-repeat`}
                      className="mb-1.5 block text-xs font-medium text-foreground"
                    >
                      Repeated prefix (%)
                    </label>
                    <input
                      id={`${prefix}-repeat`}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={100}
                      step={5}
                      value={line.repeatedPrefixPercent}
                      onChange={(e) =>
                        onUpdateLine(index, {
                          repeatedPrefixPercent: e.target.value,
                        })
                      }
                      aria-invalid={Boolean(repeatErr)}
                      aria-describedby={
                        repeatErr
                          ? `${prefix}-repeat-err`
                          : `${prefix}-repeat-hint`
                      }
                      className={cn(
                        inputBaseClass,
                        "tabular-nums",
                        repeatErr && inputErrorClass,
                      )}
                    />
                    {repeatErr ? (
                      <p
                        id={`${prefix}-repeat-err`}
                        role="alert"
                        className="mt-1 text-xs font-medium text-danger"
                      >
                        {repeatErr}
                      </p>
                    ) : (
                      <p
                        id={`${prefix}-repeat-hint`}
                        className="mt-1 text-[11px] text-muted-foreground"
                      >
                        For prompt caching
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={`${prefix}-batch`}
                      className="mb-1.5 block text-xs font-medium text-foreground"
                    >
                      Can wait 24h (%)
                    </label>
                    <input
                      id={`${prefix}-batch`}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={100}
                      step={5}
                      value={line.batchablePercent}
                      onChange={(e) =>
                        onUpdateLine(index, {
                          batchablePercent: e.target.value,
                        })
                      }
                      aria-invalid={Boolean(batchErr)}
                      aria-describedby={
                        batchErr ? `${prefix}-batch-err` : `${prefix}-batch-hint`
                      }
                      className={cn(
                        inputBaseClass,
                        "tabular-nums",
                        batchErr && inputErrorClass,
                      )}
                    />
                    {batchErr ? (
                      <p
                        id={`${prefix}-batch-err`}
                        role="alert"
                        className="mt-1 text-xs font-medium text-danger"
                      >
                        {batchErr}
                      </p>
                    ) : (
                      <p
                        id={`${prefix}-batch-hint`}
                        className="mt-1 text-[11px] text-muted-foreground"
                      >
                        For batch pricing
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </fieldset>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onAddLine}
          disabled={lines.length >= 20}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add workload line
        </Button>

        {lines.length >= 20 && (
          <p className="text-xs text-muted-foreground">
            Maximum of 20 workload lines reached.
          </p>
        )}
      </div>
    </section>
  );
}
