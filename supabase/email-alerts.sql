-- OSP website: email an alert for every new registration.
-- Run once in Supabase > SQL Editor. Safe to run again.
-- Sending goes through Resend (resend.com). Its API key lives in Supabase Vault, never in the website code.
-- The recipient and sender live in public.site_settings, editable from the admin page.

create extension if not exists pg_net;

-- ---------- settings the admin page can change ----------
create table if not exists public.site_settings (
  key   text primary key,
  value text not null default ''
);
alter table public.site_settings enable row level security;

drop policy if exists "admins read settings" on public.site_settings;
create policy "admins read settings" on public.site_settings
  for select to authenticated using (public.is_admin());
drop policy if exists "admins update settings" on public.site_settings;
create policy "admins update settings" on public.site_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

insert into public.site_settings (key, value) values
  ('alert_to',   ''),                                       -- who gets the alert (several: separate with commas)
  ('alert_from', 'OSP Website <onboarding@resend.dev>')     -- change after the domain is verified in Resend
on conflict (key) do nothing;

-- ---------- the alert itself ----------
create or replace function public.notify_new_registration()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_to   text;
  v_from text;
  v_key  text;
  rows   text;
begin
  select value into v_to   from public.site_settings where key = 'alert_to';
  select value into v_from from public.site_settings where key = 'alert_from';
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'resend_api_key' limit 1;
  if coalesce(trim(v_to), '') = '' or coalesce(v_key, '') = '' then
    return new;                                  -- not set up yet: save the registration, send nothing
  end if;

  rows :=
    '<tr><td><b>Student</b></td><td>'      || coalesce(replace(replace(replace(new.student_name, '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '') || '</td></tr>' ||
    '<tr><td><b>Email</b></td><td>'        || coalesce(replace(replace(new.email, '<', '&lt;'), '>', '&gt;'), '') || '</td></tr>' ||
    '<tr><td><b>Phone</b></td><td>'        || coalesce(replace(replace(new.phone, '<', '&lt;'), '>', '&gt;'), '') || '</td></tr>' ||
    '<tr><td><b>Olympiads</b></td><td>'    || coalesce(replace(replace(array_to_string(new.olympiads, ', '), '<', '&lt;'), '>', '&gt;'), '') || '</td></tr>' ||
    '<tr><td><b>Grade</b></td><td>'        || coalesce(replace(replace(new.grade, '<', '&lt;'), '>', '&gt;'), '') || '</td></tr>' ||
    '<tr><td><b>School</b></td><td>'       || coalesce(replace(replace(new.school, '<', '&lt;'), '>', '&gt;'), '') || '</td></tr>' ||
    '<tr><td><b>City</b></td><td>'         || coalesce(replace(replace(new.city, '<', '&lt;'), '>', '&gt;'), '') || '</td></tr>' ||
    '<tr><td><b>Date of birth</b></td><td>'|| coalesce(new.date_of_birth::text, '') || '</td></tr>' ||
    '<tr><td><b>Parent</b></td><td>'       || coalesce(replace(replace(new.parent_name, '<', '&lt;'), '>', '&gt;'), '') || '</td></tr>' ||
    '<tr><td><b>Parent phone</b></td><td>' || coalesce(replace(replace(new.parent_phone, '<', '&lt;'), '>', '&gt;'), '') || '</td></tr>' ||
    '<tr><td><b>Heard from</b></td><td>'   || coalesce(replace(replace(new.heard_from, '<', '&lt;'), '>', '&gt;'), '') || '</td></tr>';

  perform net.http_post(
    url     := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_key, 'Content-Type', 'application/json'),
    body    := jsonb_build_object(
      'from',     coalesce(nullif(trim(v_from), ''), 'OSP Website <onboarding@resend.dev>'),
      'to',       (select jsonb_agg(trim(x)) from unnest(string_to_array(v_to, ',')) x where trim(x) <> ''),
      'reply_to', new.email,
      'subject',  'New registration: ' || new.student_name || ' (' || array_to_string(new.olympiads, ', ') || ')',
      'html',     '<p>A new registration just arrived on olympiadsocietyofpakistan.com.</p>'
               || '<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">' || rows || '</table>'
               || '<p>Reply to this email to answer the student. See all registrations at '
               || '<a href="https://www.olympiadsocietyofpakistan.com/admin.html">the admin page</a>.</p>'
    )
  );
  return new;
exception when others then
  return new;                                    -- an email problem must never block a registration
end;
$$;

drop trigger if exists registrations_email_alert on public.registrations;
create trigger registrations_email_alert
  after insert on public.registrations
  for each row execute function public.notify_new_registration();
