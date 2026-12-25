-- TokenTrim Phase 4 Supabase schema
-- Run this in the Supabase SQL Editor.
-- Security model:
--   * Row Level Security (RLS) is ENABLED on every table with ZERO policies for anon/authenticated.
--   * Automatic API grants are assumed disabled; all table and function privileges are
--     explicitly revoked from PUBLIC, anon, and authenticated and granted ONLY to service_role.
--   * Never expose SUPABASE_SERVICE_ROLE_KEY to the client bundle.

create extension if not exists pgcrypto;

-- 1. Public shareable reports (anonymized: NO email, company, role, spend band, user labels, or AI notes)
create table if not exists public.reports (
  id text primary key check (char_length(id) between 8 and 32),
  workload_json jsonb not null,
  results_json jsonb not null,
  pricing_checked_date text not null default '2026-12-23',
  created_at timestamptz not null default now()
);

-- 2. Captured leads (private: never queried by public report route)
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id text not null references public.reports(id) on delete cascade,
  email text not null check (char_length(email) between 3 and 320),
  company_name text check (company_name is null or char_length(company_name) <= 120),
  role text check (role is null or char_length(role) <= 120),
  monthly_spend_band text check (
    monthly_spend_band is null or monthly_spend_band in (
      'under_500',
      '500_to_2k',
      '2k_to_10k',
      '10k_to_50k',
      'over_50k'
    )
  ),
  intent text not null default 'report_email' check (
    intent in ('report_email', 'price_drop_alert', 'meterline_call')
  ),
  email_status text not null default 'pending' check (email_status in ('pending', 'sent', 'failed', 'skipped')),
  email_error text check (email_error is null or char_length(email_error) <= 300),
  created_at timestamptz not null default now()
);

create index if not exists idx_leads_report_id on public.leads(report_id);
create index if not exists idx_leads_created_at on public.leads(created_at desc);

-- 3. Fixed-window rate limits (stores HMAC-SHA256 hashes only — never raw IPs or emails)
create table if not exists public.rate_limits (
  subject_hash text not null,
  endpoint text not null,
  window_start timestamptz not null,
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (subject_hash, endpoint, window_start)
);

-- 4. Atomic daily LLM spend ledger (UTC day; hard-capped at $5.00 in SQL and app code)
create table if not exists public.llm_daily_spend (
  day date primary key,
  reserved_usd numeric(12, 6) not null default 0 check (reserved_usd >= 0),
  actual_usd numeric(12, 6) not null default 0 check (actual_usd >= 0),
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now()
);

-- Enable RLS on all tables (no policies = deny all for anon/authenticated)
alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.rate_limits enable row level security;
alter table public.llm_daily_spend enable row level security;

-- Lock down table grants strictly to service_role
revoke all on table public.reports from public, anon, authenticated;
revoke all on table public.leads from public, anon, authenticated;
revoke all on table public.rate_limits from public, anon, authenticated;
revoke all on table public.llm_daily_spend from public, anon, authenticated;

grant select, insert on table public.reports to service_role;
grant select, insert, update on table public.leads to service_role;
grant select, insert, update, delete on table public.rate_limits to service_role;
grant select, insert, update on table public.llm_daily_spend to service_role;

-- Atomic fixed-window rate limiter RPC.
-- Returns true if the request is allowed and counted, false if the limit is already reached.
create or replace function public.check_and_increment_rate_limit(
  p_subject_hash text,
  p_endpoint text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_window_start timestamptz;
  v_allowed boolean := false;
begin
  if p_limit is null or p_limit <= 0 or p_window_seconds is null or p_window_seconds <= 0 then
    return false;
  end if;

  v_window_start := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );

  insert into public.rate_limits (subject_hash, endpoint, window_start, request_count, updated_at)
  values (p_subject_hash, p_endpoint, v_window_start, 1, now())
  on conflict (subject_hash, endpoint, window_start) do update
    set request_count = public.rate_limits.request_count + 1,
        updated_at = now()
    where public.rate_limits.request_count < p_limit
  returning true into v_allowed;

  return coalesce(v_allowed, false);
end;
$$;

-- Atomic daily LLM spend reservation RPC.
-- Enforces a hard $5.00/day ceiling even if a larger p_daily_cap_usd is passed.
-- Returns true ONLY when the full reservation fits inside the cap.
create or replace function public.reserve_llm_budget(
  p_day date,
  p_reserve_usd numeric,
  p_daily_cap_usd numeric
)
returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_cap numeric(12, 6);
  v_reserve numeric(12, 6);
  v_reserved boolean := false;
begin
  if p_day is null or p_reserve_usd is null or p_daily_cap_usd is null then
    return false;
  end if;

  v_cap := least(greatest(p_daily_cap_usd, 0), 5.000000);
  v_reserve := greatest(p_reserve_usd, 0);

  if v_cap <= 0 or v_reserve <= 0 or v_reserve > v_cap then
    return false;
  end if;

  insert into public.llm_daily_spend (day, reserved_usd, actual_usd, request_count, updated_at)
  values (p_day, v_reserve, 0, 1, now())
  on conflict (day) do update
    set reserved_usd = public.llm_daily_spend.reserved_usd + v_reserve,
        request_count = public.llm_daily_spend.request_count + 1,
        updated_at = now()
    where public.llm_daily_spend.reserved_usd + v_reserve <= v_cap
  returning true into v_reserved;

  return coalesce(v_reserved, false);
end;
$$;

-- Reconcile actual LLM spend ONLY after Gemini returns confirmed usageMetadata.
-- Never call this on timeout, error, or missing usage metadata so the full reservation stays held.
create or replace function public.reconcile_llm_budget(
  p_day date,
  p_reserved_usd numeric,
  p_actual_usd numeric
)
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_reserved numeric(12, 6);
  v_actual numeric(12, 6);
begin
  if p_day is null or p_reserved_usd is null or p_actual_usd is null then
    return;
  end if;

  v_reserved := greatest(p_reserved_usd, 0);
  v_actual := greatest(p_actual_usd, 0);

  update public.llm_daily_spend
  set reserved_usd = greatest(0, reserved_usd - v_reserved + v_actual),
      actual_usd = actual_usd + v_actual,
      updated_at = now()
  where day = p_day;
end;
$$;

-- Lock down RPC execution strictly to service_role
revoke all on function public.check_and_increment_rate_limit(text, text, integer, integer) from public, anon, authenticated;
revoke all on function public.reserve_llm_budget(date, numeric, numeric) from public, anon, authenticated;
revoke all on function public.reconcile_llm_budget(date, numeric, numeric) from public, anon, authenticated;

grant execute on function public.check_and_increment_rate_limit(text, text, integer, integer) to service_role;
grant execute on function public.reserve_llm_budget(date, numeric, numeric) to service_role;
grant execute on function public.reconcile_llm_budget(date, numeric, numeric) to service_role;
