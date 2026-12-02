-- 0004: hardening of `purchases` and `profiles` (security audit 2026-12-02,
-- findings A-02, M-03 and M-07). Apply BEFORE deploying the code that ships
-- with it. Order and checks: docs/11-reactivacion-seguridad.md.

begin;

-- ---------------------------------------------------------------------------
-- 1. New status `disputed` (Hotmart PROTESTED / BLOCKED). It revokes access
--    like a refund, but an APPROVED that resolves the dispute can restore it.
-- ---------------------------------------------------------------------------
alter table public.purchases drop constraint if exists purchases_status_check;
alter table public.purchases add constraint purchases_status_check
  check (status in ('active', 'refunded', 'cancelled', 'chargeback', 'disputed'));

-- ---------------------------------------------------------------------------
-- 2. Buyers may read only the columns the app needs. `raw_payload` (and
--    `hotmart_transaction_id`, `updated_at`) are no longer readable through
--    the API with a buyer's session. The webhook and admin use service_role,
--    which is not affected by these grants.
-- ---------------------------------------------------------------------------
revoke select on public.purchases from anon, authenticated;
grant select (id, buyer_email, user_id, product_id, status, purchased_at)
  on public.purchases to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Remove the hottok and extra personal data already stored in
--    raw_payload. Old rows kept the whole Hotmart body, secret included.
--    Keeps only what the new webhook stores. Irreversible: take a backup
--    first if you want the original payloads (see the doc).
-- ---------------------------------------------------------------------------
update public.purchases
set raw_payload = jsonb_strip_nulls(jsonb_build_object(
      'event',       raw_payload ->> 'event',
      'status',      coalesce(raw_payload #>> '{data,purchase,status}', raw_payload ->> 'status'),
      'product_id',  coalesce(raw_payload #>> '{data,product,id}', raw_payload ->> 'prod'),
      'transaction', coalesce(raw_payload #>> '{data,purchase,transaction}', raw_payload ->> 'transaction'),
      'cleaned_at',  now()
    ))
where raw_payload is not null
  and (raw_payload ? 'hottok' or raw_payload ? 'data' or raw_payload ? 'email');

-- ---------------------------------------------------------------------------
-- 4. profiles: nobody but the server may change a profile. The old policy let
--    any user run `update profiles set role = 'admin'` on their own row. The
--    app never updates profiles, so the policy goes away entirely.
-- ---------------------------------------------------------------------------
drop policy if exists "profiles are updatable by their owner" on public.profiles;
revoke insert, update, delete on public.profiles from anon, authenticated;

commit;

-- Rollback (only if something breaks; it re-opens A-02 and M-07):
--   grant select on public.purchases to authenticated;
--   create policy "profiles are updatable by their owner" on public.profiles
--     for update using (auth.uid() = id);
--   grant update on public.profiles to authenticated;
--   (the raw_payload cleanup cannot be undone; restore from backup if needed)
--   'disputed' rows must be changed before restoring the old check constraint.
