/**
 * Pure deterministic LLM cost optimization engine.
 * No network calls, no LLM calls, no side effects.
 *
 * TODO (Cost Engine phase): Implement non-double-counting lever pipeline:
 *   1. Current monthly baseline
 *   2. Model downgrade (cheapest model meeting quality tier for task)
 *   3. Prompt caching (on the selected target model's real cache pricing)
 *   4. Batch pricing (on the batchable share of requests)
 *   5. Routing split (explicit assumed split documented in UI & ARCHITECTURE.md)
 *   6. Committed capacity (Meterline flat 20% off list price)
 */

export interface EnginePlaceholderStatus {
  implemented: false;
  deterministicOnly: true;
}

export function getEngineStatus(): EnginePlaceholderStatus {
  return {
    implemented: false,
    deterministicOnly: true,
  };
}
