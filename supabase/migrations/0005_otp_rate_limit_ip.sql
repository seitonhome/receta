-- 0005: atomic sign-in rate limit by email AND by IP (audit finding M-05).
-- Replaces the count-then-insert done in the app (racy, email only, and it
-- failed open). The app calls this function with the service_role client and
-- refuses to send a code if the call errors (fails closed).
-- Apply BEFORE deploying the matching code: without this function nobody can
-- request a sign-in code.

begin;

alter table public.otp_requests add column if not exists ip text;
create index if not exists otp_requests_ip_time_idx on public.otp_requests (ip, requested_at);

create or replace function public.register_otp_request(
  p_email text,
  p_ip text,
  p_email_max int default 3,
  p_email_window interval default interval '10 minutes',
  p_ip_max int default 10,
  p_ip_window interval default interval '1 hour'
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email_count int;
  v_ip_count int;
begin
  -- Serialise concurrent calls so two requests can't both pass the count.
  perform pg_advisory_xact_lock(hashtext('otp_requests'));

  select count(*) into v_email_count
  from public.otp_requests
  where email = p_email and requested_at > now() - p_email_window;

  select count(*) into v_ip_count
  from public.otp_requests
  where p_ip is not null and ip = p_ip and requested_at > now() - p_ip_window;

  if v_email_count >= p_email_max or v_ip_count >= p_ip_max then
    return false;
  end if;

  insert into public.otp_requests (email, ip) values (p_email, p_ip);

  -- Housekeeping: the table only needs the last day.
  delete from public.otp_requests where requested_at < now() - interval '1 day';

  return true;
end;
$$;

revoke all on function public.register_otp_request(text, text, int, interval, int, interval) from public, anon, authenticated;
grant execute on function public.register_otp_request(text, text, int, interval, int, interval) to service_role;

commit;

-- Rollback:
--   drop function if exists public.register_otp_request(text, text, int, interval, int, interval);
--   (the app then fails closed: deploy the previous code first)
