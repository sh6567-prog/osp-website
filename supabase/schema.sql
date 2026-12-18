-- =====================================================================
-- OSP website database: olympiads, registrations and admins.
-- Run this whole file once in Supabase: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again: it only creates what is missing and
-- refreshes the security rules.
-- =====================================================================

-- ---------- admins: who may edit olympiads and read registrations ----------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- olympiads: everything the website shows about each one ----------
create table if not exists public.olympiads (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name          text not null,                 -- "Asia-Pacific Olympiad in Artificial Intelligence"
  short_name    text not null,                 -- "APOAI"
  subject       text not null,                 -- "Artificial Intelligence"
  color         text not null default '#1FA67A' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  status        text not null default 'coming_soon' check (status in ('open', 'coming_soon', 'closed')),
  status_note   text default 'Being brought to Pakistan',
  headline      text,                          -- big line on its page, e.g. "Teach a machine to think."
  summary       text,                          -- one paragraph about the olympiad
  next_edition  text,                          -- "1-4 May 2027 · Moscow"
  eligibility   text,                          -- "Born on or after 1 July 2007"
  osp_deadline  text default '[To be announced]',
  osp_fee       text default '[To be announced]',
  official_url  text,
  stats         jsonb not null default '[]'::jsonb,  -- [{"value":"128","label":"contestants at the first APOAI"}]
  steps         jsonb not null default '[]'::jsonb,  -- [{"date":"2 May 2027","title":"Contest day","body":"..."}]
  source_note   text,                          -- where the facts come from
  sort_order    int  not null default 100,
  published     boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists olympiads_touch on public.olympiads;
create trigger olympiads_touch before update on public.olympiads
  for each row execute function public.touch_updated_at();

-- ---------- registrations: students who sign up ----------
create table if not exists public.registrations (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  student_name    text not null check (char_length(student_name) between 2 and 120),
  email           text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  phone           text check (char_length(phone) <= 30),
  date_of_birth   date,
  grade           text not null check (char_length(grade) <= 40),
  school          text check (char_length(school) <= 160),
  city            text check (char_length(city) <= 80),
  olympiads       text[] not null check (cardinality(olympiads) between 1 and 12),
  parent_name     text check (char_length(parent_name) <= 120),
  parent_phone    text check (char_length(parent_phone) <= 30),
  parent_consent  boolean not null check (parent_consent),
  heard_from      text check (char_length(heard_from) <= 80),
  status          text not null default 'new' check (status in ('new', 'contacted', 'confirmed', 'withdrawn')),
  admin_notes     text
);

create index if not exists registrations_created_idx on public.registrations (created_at desc);

-- ---------- security rules (row level security) ----------
alter table public.admins        enable row level security;
alter table public.olympiads     enable row level security;
alter table public.registrations enable row level security;

drop policy if exists "admins see themselves" on public.admins;
create policy "admins see themselves" on public.admins
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "public reads published olympiads" on public.olympiads;
create policy "public reads published olympiads" on public.olympiads
  for select to anon, authenticated using (published or public.is_admin());

drop policy if exists "admins write olympiads" on public.olympiads;
create policy "admins write olympiads" on public.olympiads
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone can register" on public.registrations;
create policy "anyone can register" on public.registrations
  for insert to anon, authenticated
  with check (status = 'new' and admin_notes is null);

drop policy if exists "admins read registrations" on public.registrations;
create policy "admins read registrations" on public.registrations
  for select to authenticated using (public.is_admin());

drop policy if exists "admins update registrations" on public.registrations;
create policy "admins update registrations" on public.registrations
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete registrations" on public.registrations;
create policy "admins delete registrations" on public.registrations
  for delete to authenticated using (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.olympiads to anon, authenticated;
grant insert, update, delete on public.olympiads to authenticated;
grant insert on public.registrations to anon, authenticated;
grant select, update, delete on public.registrations to authenticated;
grant select on public.admins to authenticated;

-- ---------- starting data: the two olympiads already on the site ----------
insert into public.olympiads
  (slug, name, short_name, subject, color, status, status_note, headline, summary, next_edition, eligibility,
   official_url, stats, steps, source_note, sort_order, published)
values
('ai', 'Asia-Pacific Olympiad in Artificial Intelligence', 'APOAI', 'Artificial Intelligence', '#3DD6F5', 'open',
 'Being brought to Pakistan', 'Teach a machine to think.',
 'The Asia-Pacific Olympiad in Artificial Intelligence brings secondary-school students from across the region together to solve practical machine-learning and AI tasks, on the same standard as the International Olympiad in AI.',
 '1–4 May 2027 · Moscow', 'Born on or after 1 July 2007', 'https://apoai.org',
 '[{"value":"128","label":"contestants at the first APOAI"},{"value":"18","label":"countries and regions"},{"value":"10","label":"gold medals awarded"},{"value":"6h","label":"on contest day, solo"}]',
 '[{"date":"At home · [dates TBA]","title":"Get selected","body":"No one enters APOAI alone. Each country''s Local Organiser picks its team. [How the Pakistan selection will work: to be announced]"},
   {"date":"Team named · March 2027","title":"Make the team","body":"Up to four contestants, one team leader and an optional deputy."},
   {"date":"1 May 2027","title":"Arrive and warm up","body":"Opening ceremony, a practice round and a welcome evening."},
   {"date":"2 May 2027 · 10:00–16:00","title":"Contest day","body":"Six hours of individual, data-driven machine-learning tasks, all in English."},
   {"date":"3 May 2027","title":"Medals","body":"Solutions review, then the closing ceremony: gold, silver, bronze and honourable mentions."}]',
 'Source: apoai.org. OSP is not yet a confirmed partner or Local Organiser.', 10, true),
('chemistry', 'International Mendeleev Chemistry Olympiad', 'IMChO', 'Chemistry', '#E9508A', 'open',
 'Being brought to Pakistan', 'Build matter from scratch.',
 'The International Mendeleev Chemistry Olympiad grew out of the old All-Union olympiad and is now a flagship project of Lomonosov Moscow State University and the Andrey Melnichenko Foundation. In 2026 it held its 60th edition.',
 '[Dates to be announced]', '[To be announced]', 'https://mendeleevolympiad.org',
 '[{"value":"60","label":"editions so far"},{"value":"37","label":"countries in 2026"},{"value":"161","label":"students in 2026"},{"value":"3","label":"rounds: two theory, one lab"}]',
 '[{"date":"Round 1","title":"Theory round one","body":"Written problems that reward reasoning over memory."},
   {"date":"Round 2","title":"Theory round two","body":"A second written paper that goes deeper across the branches of chemistry."},
   {"date":"Round 3","title":"Experimental round","body":"Hands in the lab: real reagents, real glassware, results you have to defend."}]',
 'Source: mendeleevolympiad.org. OSP is not yet a confirmed partner.', 20, true)
on conflict (slug) do nothing;

-- =====================================================================
-- AFTER running this file, make yourself an admin:
--   1. Authentication -> Users -> Add user -> "Create new user"
--      (your email + a strong password, tick "Auto Confirm User").
--   2. Run this one line, with your email:
--      insert into public.admins (user_id, email)
--      select id, email from auth.users where email = 'you@example.com';
-- =====================================================================
