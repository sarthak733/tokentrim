/**
 * Server-only abuse protection helpers:
 *   - Client IP extraction using Vercel's edge-managed, non-spoofable header
 *   - HMAC-SHA256 hashing of IPs and normalized email addresses (no raw PII stored)
 *   - Atomic fixed-window rate limiting backed by Supabase Postgres RPC
 *
 * Vercel header reference (official docs):
 * https://vercel.com/docs/headers/request-headers
 * On Vercel, `x-vercel-forwarded-for` is populated by Vercel's edge network
 * from the actual client connection and cannot be spoofed by the client (even
 * when a Trusted Proxy is configured in front of Vercel).
 */

import crypto from "node:crypto";
import { getServerEnv } from "@/lib/server/env";
import { getSupabaseAdmin } from "@/lib/server/supabase";

export const RATE_LIMIT_RULES = {
  intakePerIp: {
    endpoint: "intake_ip",
    limit: 10,
    windowSeconds: 3600,
  },
  leadsPerIp: {
    endpoint: "leads_ip",
    limit: 5,
    windowSeconds: 3600,
  },
  leadsPerEmail: {
    endpoint: "leads_email",
    limit: 3,
    windowSeconds: 86400,
  },
} as const;

/**
 * Extracts the client IP from request headers.
 * Uses `x-vercel-forwarded-for` first (Vercel edge-managed, non-spoofable).
 * Falls back to `x-real-ip` and then leftmost `x-forwarded-for` only for
 * local non-Vercel environments.
 */
export function getClientIp(
  headers: Pick<Headers, "get">,
  options?: { isVercel?: boolean },
): string {
  const isVercel = options?.isVercel ?? getServerEnv().isVercel;

  const vercelIp = headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercelIp) return vercelIp;

  const realIp = headers.get("x-real-ip")?.split(",")[0]?.trim();
  if (realIp) return realIp;

  if (!isVercel) {
    const forwardedIp = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (forwardedIp) return forwardedIp;
  }

  return "unknown";
}

/**
 * Computes a domain-separated HMAC-SHA256 digest so IP hashes and email hashes
 * can never collide and raw values are never persisted in rate_limits.
 */
export function hashSubject(
  kind: "ip" | "email",
  rawValue: string,
  salt: string,
): string {
  const normalized = rawValue.trim().toLowerCase();
  return crypto
    .createHmac("sha256", salt)
    .update(`${kind}:${normalized}`)
    .digest("hex");
}

export type RateLimitCheckResult =
  | { allowed: true }
  | { allowed: false; reason: "limit_exceeded" | "unavailable" };

/**
 * Atomically checks and increments a fixed-window rate limit in Supabase.
 * Fails closed (`allowed: false, reason: "unavailable"`) if Supabase or
 * RATE_LIMIT_SALT is unconfigured or the RPC errors.
 */
export async function checkRateLimit(params: {
  kind: "ip" | "email";
  rawValue: string;
  endpoint: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitCheckResult> {
  const env = getServerEnv();
  const supabase = getSupabaseAdmin();

  if (!supabase || !env.rateLimitSalt) {
    return { allowed: false, reason: "unavailable" };
  }

  const subjectHash = hashSubject(params.kind, params.rawValue, env.rateLimitSalt);

  try {
    const { data, error } = await supabase.rpc("check_and_increment_rate_limit", {
      p_subject_hash: subjectHash,
      p_endpoint: params.endpoint,
      p_limit: params.limit,
      p_window_seconds: params.windowSeconds,
    });

    if (error || typeof data !== "boolean") {
      return { allowed: false, reason: "unavailable" };
    }

    return data ? { allowed: true } : { allowed: false, reason: "limit_exceeded" };
  } catch {
    return { allowed: false, reason: "unavailable" };
  }
}
