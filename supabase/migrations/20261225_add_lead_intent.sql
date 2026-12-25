-- Idempotent migration for existing TokenTrim Supabase databases.
-- Adds `intent` to `public.leads` so we can distinguish:
--   * report_email     (standard save & email report link)
--   * price_drop_alert (under $50/mo email signup; no automatic alerts promised)
--   * meterline_call   (over $1,000/mo request a call with Meterline)
-- Existing RLS and service_role-only grants remain unchanged.

alter table public.leads
  add column if not exists intent text not null default 'report_email';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'leads_intent_check'
      and conrelid = 'public.leads'::regclass
  ) then
    alter table public.leads
      add constraint leads_intent_check
      check (intent in ('report_email', 'price_drop_alert', 'meterline_call'));
  end if;
end $$;
