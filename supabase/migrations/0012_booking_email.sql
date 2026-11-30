-- Send booking emails from the database.
-- The Resend key is NOT in this file. It lives in private.mail_config.

create extension if not exists pg_net;
create extension if not exists pg_cron;

create schema if not exists private;

create table if not exists private.mail_config (
  id int primary key default 1 check (id = 1),
  resend_key text not null,
  from_email text not null,
  site_url text not null
);

alter table private.mail_config enable row level security;

revoke all on schema private from public, anon, authenticated;
revoke all on table private.mail_config from public, anon, authenticated, service_role;

create or replace function private.h(p_text text)
returns text
language sql
immutable
as $$
  select replace(replace(replace(coalesce(p_text, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;');
$$;

create or replace function private.send_notification(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_job public.notification_jobs;
  v_key text;
  v_from text;
  v_site text;
  v_email text;
  v_name text;
  v_staff text;
  v_services text;
  v_reference text;
  v_when text;
  v_hold text;
  v_deposit numeric;
  v_token text;
  v_manage text;
  v_subject text;
  v_title text;
  v_inner text;
  v_details text;
  v_link text;
  v_pay text;
  v_html text;
  v_text text;
  v_body jsonb;
  v_req bigint;
  v_kind text;
begin
  select * into v_job
  from public.notification_jobs
  where id = p_id
  for update;

  if not found or v_job.status <> 'queued' or v_job.channel <> 'email' or v_job.scheduled_for > now() then
    return;
  end if;

  select resend_key, from_email, site_url
    into v_key, v_from, v_site
  from private.mail_config
  where id = 1;

  if coalesce(v_key, '') = '' then
    update public.notification_jobs set error = 'Mail is not configured' where id = p_id;
    return;
  end if;

  select c.email,
         coalesce(nullif(c.full_name, ''), 'there'),
         s.full_name,
         b.reference,
         to_char(b.starts_at at time zone 'Africa/Accra', 'FMDay, FMDD FMMonth YYYY, HH12:MI AM'),
         coalesce((
           select string_agg(bs.name_snapshot, ', ' order by bs.name_snapshot)
           from public.booking_services bs
           where bs.booking_id = b.id
         ), ''),
         b.deposit_amount,
         case
           when b.deposit_hold_until is null then ''
           else to_char(b.deposit_hold_until at time zone 'Africa/Accra', 'FMDay, FMDD FMMonth YYYY, HH12:MI AM')
         end
    into v_email, v_name, v_staff, v_reference, v_when, v_services, v_deposit, v_hold
  from public.bookings b
  join public.clients c on c.id = b.client_id
  join public.staff s on s.id = b.staff_id
  where b.id = v_job.booking_id;

  if coalesce(v_email, '') = '' then
    update public.notification_jobs
      set status = 'skipped', error = 'No email on file'
      where id = p_id;
    return;
  end if;

  v_kind := v_job.kind::text;
  v_token := coalesce(v_job.payload->>'manage_token', '');
  v_manage := case
    when v_token <> '' then rtrim(v_site, '/') || '/manage/' || v_token
    else rtrim(v_site, '/')
  end;
  v_details := private.h(v_services) || '<br/>' || private.h(v_when)
    || '<br/>with ' || private.h(v_staff) || '<br/>Ref: ' || private.h(v_reference);
  v_link := case
    when v_token <> '' then '<p><a href="' || v_manage || '">Cancel or reschedule</a></p>'
    else ''
  end;
  v_pay := case
    when coalesce(v_deposit, 0) > 0 then
      '<p>This booking is <strong>pending deposit</strong> of GHS '
      || trim(to_char(v_deposit, 'FM999999990.00'))
      || '. Please send Mobile Money using your reference <strong>'
      || private.h(v_reference) || '</strong>'
      || case when v_hold <> '' then ' before ' || private.h(v_hold) else '' end
      || '. Pay the remaining balance in person at the salon.</p>'
    else '<p>Please pay in person at the salon. There is no online payment for this booking.</p>'
  end;

  v_subject := case v_kind
    when 'reminder' then 'Reminder: Mïelle L''amour — ' || v_reference
    when 'cancelled' then 'Cancelled: ' || v_reference || ' | Mïelle L''amour'
    when 'rescheduled' then 'Rescheduled: ' || v_reference || ' | Mïelle L''amour'
    when 'deposit_expired' then 'Hold released: ' || v_reference || ' | Mïelle L''amour'
    when 'deposit_received' then 'Deposit received: ' || v_reference || ' | Mïelle L''amour'
    else 'Booking ' || v_reference || ' | Mïelle L''amour'
  end;
  v_title := case v_kind
    when 'reminder' then 'See you tomorrow'
    when 'cancelled' then 'Booking cancelled'
    when 'rescheduled' then 'Your new time'
    when 'deposit_expired' then 'Deposit hold ended'
    when 'deposit_received' then 'You are confirmed'
    else 'You are booked'
  end;
  v_inner := case v_kind
    when 'reminder' then
      '<p>Dear ' || private.h(v_name) || ',</p><p>This is a reminder of your appointment at <strong>Mïelle L''amour</strong>.</p><p>'
      || v_details || '</p>' || v_link
      || '<p>Please cancel or reschedule at least 24 hours before your appointment.</p>'
    when 'cancelled' then
      '<p>Dear ' || private.h(v_name) || ',</p><p>Your booking ' || private.h(v_reference)
      || ' has been cancelled. We hope to see you another time.</p>'
    when 'rescheduled' then
      '<p>Dear ' || private.h(v_name) || ',</p><p>Your booking ' || private.h(v_reference)
      || ' is now ' || private.h(v_when) || ' with ' || private.h(v_staff) || '.</p>' || v_link
    when 'deposit_expired' then
      '<p>Dear ' || private.h(v_name) || ',</p><p>We did not receive a deposit for '
      || private.h(v_reference) || ' in time, so the slot has been released. You are welcome to book again.</p>'
    when 'deposit_received' then
      '<p>Dear ' || private.h(v_name) || ',</p><p>Thank you. Your deposit for '
      || private.h(v_reference) || ' is marked as received. We will see you ' || private.h(v_when) || '.</p>' || v_link
    else
      '<p>Dear ' || private.h(v_name) || ',</p><p>Thank you for booking with <strong>Mïelle L''amour</strong>.</p><p>'
      || v_details || '</p>' || v_pay || v_link
      || '<p>Please cancel or reschedule at least 24 hours before your appointment.</p>'
  end;
  v_text := v_title || ' ' || v_reference || ' on ' || coalesce(v_when, '') || '. ' || v_manage;
  v_html := '<!doctype html><html><body style="margin:0;background:#f7e3ea;font-family:Georgia,serif;color:#2b2b2b;">'
    || '<div style="max-width:560px;margin:24px auto;padding:32px;background:#fff;border:1px solid #E7A0B8;border-radius:16px;">'
    || '<p style="text-align:center;letter-spacing:.28em;font-size:12px;color:#C45C82;">MIELLE L''AMOUR</p>'
    || '<h1 style="text-align:center;font-weight:500;">' || v_title || '</h1>'
    || '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;">' || v_inner || '</div>'
    || '</div></body></html>';

  v_body := jsonb_build_object(
    'from', v_from,
    'to', jsonb_build_array(v_email),
    'subject', v_subject,
    'html', v_html,
    'text', v_text
  );

  v_req := net.http_post(
    url := 'https://api.resend.com/emails',
    body := v_body,
    params := '{}'::jsonb,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_key
    ),
    timeout_milliseconds := 8000
  );

  update public.notification_jobs
    set status = 'processing',
        error = null,
        payload = coalesce(payload, '{}'::jsonb) || jsonb_build_object('net_id', v_req)
    where id = p_id;
exception when others then
  update public.notification_jobs
    set error = left(regexp_replace(sqlerrm, 're_[A-Za-z0-9_]+', '[key]', 'g'), 400)
    where id = p_id and status = 'queued';
end;
$$;

create or replace function private.reconcile_mail()
returns int
language plpgsql
security definer
set search_path = public, private
as $$
declare
  n int;
begin
  update public.notification_jobs j
    set status = case
          when r.timed_out or coalesce(r.error_msg, '') <> '' then 'failed'::public.notification_status
          when r.status_code between 200 and 299 then 'sent'::public.notification_status
          when r.status_code >= 400 then 'failed'::public.notification_status
          else j.status
        end,
        sent_at = case
          when r.status_code between 200 and 299 then now()
          else j.sent_at
        end,
        error = case
          when r.status_code between 200 and 299 then null
          else left(regexp_replace(coalesce(r.error_msg, r.content, ''), 're_[A-Za-z0-9_]+', '[key]', 'g'), 400)
        end
  from net._http_response r
  where j.status = 'processing'
    and j.payload ? 'net_id'
    and (j.payload->>'net_id')::bigint = r.id
    and (r.status_code is not null or r.timed_out or coalesce(r.error_msg, '') <> '');
  get diagnostics n = row_count;
  return n;
end;
$$;

create or replace function private.dispatch_due_mail()
returns int
language plpgsql
security definer
set search_path = public, private
as $$
declare
  r record;
  n int := 0;
begin
  perform private.reconcile_mail();
  for r in
    select id
    from public.notification_jobs
    where status = 'queued'
      and channel = 'email'
      and scheduled_for <= now()
    order by scheduled_for
    limit 20
    for update skip locked
  loop
    perform private.send_notification(r.id);
    n := n + 1;
  end loop;
  return n;
end;
$$;

create or replace function private.notification_job_send()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if new.channel = 'email' and new.status = 'queued' and new.scheduled_for <= now() then
    perform private.send_notification(new.id);
  end if;
  return new;
exception when others then
  return new;
end;
$$;

drop trigger if exists notification_jobs_send on public.notification_jobs;

create trigger notification_jobs_send
after insert on public.notification_jobs
for each row
execute function private.notification_job_send();

revoke all on all functions in schema private from public, anon, authenticated;

do $cron$
begin
  perform cron.unschedule('mielle-booking-mail');
exception when others then
  null;
end
$cron$;

select cron.schedule(
  'mielle-booking-mail',
  '*/5 * * * *',
  'select private.dispatch_due_mail()'
);
