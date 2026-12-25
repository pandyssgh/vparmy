-- GUVP / RMRP portal schema. Run in Supabase SQL Editor as project owner.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  discord_id text unique,
  surname text not null default '',
  first_name text not null default '',
  patronymic text not null default '',
  rank text not null default 'Рядовой',
  static_id text not null default '',
  position text not null default 'Стажёр ВП',
  access_level text not null default 'none' check (access_level in ('none','member','senior','leadership')),
  application_status text not null default 'pending' check (application_status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.knowledge_articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Общее',
  body text not null default '',
  published boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.document_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  fields jsonb not null default '[]'::jsonb,
  template_body text not null default '',
  active boolean not null default true,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.promotion_criteria (
  id uuid primary key default gen_random_uuid(),
  target_rank text not null unique,
  minimum_points integer not null default 0 check (minimum_points >= 0),
  minimum_days integer not null default 0 check (minimum_days >= 0),
  required_articles jsonb not null default '[]'::jsonb,
  required_reports jsonb not null default '[]'::jsonb,
  notes text not null default '',
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.point_rules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  points integer not null,
  description text not null default '',
  active boolean not null default true,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.point_transactions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  points integer not null,
  reason text not null,
  week_start date not null,
  approved_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  report_type text not null,
  title text not null default '',
  content jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','approved','rejected','returned')),
  review_comment text not null default '',
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  target_table text not null,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.current_access_level()
returns text language sql stable security definer set search_path = public
as $$ select coalesce((select access_level from public.profiles where id = auth.uid()), 'none') $$;

create or replace function public.is_approved_member()
returns boolean language sql stable security definer set search_path = public
as $$ select public.current_access_level() in ('member','senior','leadership') $$;

create or replace function public.is_senior_or_higher()
returns boolean language sql stable security definer set search_path = public
as $$ select public.current_access_level() in ('senior','leadership') $$;

create or replace function public.is_leadership()
returns boolean language sql stable security definer set search_path = public
as $$ select public.current_access_level() = 'leadership' $$;

-- A user may edit their personal card, but never grant themselves permissions/status.
create or replace function public.protect_profile_permissions()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is not null and auth.uid() = old.id and not public.is_leadership() then
    new.access_level := old.access_level;
    new.application_status := old.application_status;
    new.discord_id := old.discord_id;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists protect_profile_permissions_trigger on public.profiles;
create trigger protect_profile_permissions_trigger before update on public.profiles
for each row execute function public.protect_profile_permissions();

alter table public.profiles enable row level security;
alter table public.knowledge_articles enable row level security;
alter table public.document_templates enable row level security;
alter table public.promotion_criteria enable row level security;
alter table public.point_rules enable row level security;
alter table public.point_transactions enable row level security;
alter table public.reports enable row level security;
alter table public.audit_log enable row level security;

-- Profiles: own profile for pending users; approved members can see the roster.
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select to authenticated
using (id = auth.uid() or public.is_approved_member());
drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self" on public.profiles for insert to authenticated
with check (id = auth.uid() and access_level = 'none' and application_status = 'pending');
drop policy if exists "profiles_update_self_or_leadership" on public.profiles;
create policy "profiles_update_self_or_leadership" on public.profiles for update to authenticated
using (id = auth.uid() or public.is_leadership())
with check (id = auth.uid() or public.is_leadership());

-- Internal reference materials are visible only to approved staff.
create policy "knowledge_read_members" on public.knowledge_articles for select to authenticated
using (public.is_approved_member() and (published = true or public.is_leadership()));
create policy "knowledge_manage_leadership" on public.knowledge_articles for all to authenticated
using (public.is_leadership()) with check (public.is_leadership());
create policy "templates_read_members" on public.document_templates for select to authenticated
using (public.is_approved_member() and (active = true or public.is_leadership()));
create policy "templates_manage_leadership" on public.document_templates for all to authenticated
using (public.is_leadership()) with check (public.is_leadership());
create policy "criteria_read_members" on public.promotion_criteria for select to authenticated using (public.is_approved_member());
create policy "criteria_manage_leadership" on public.promotion_criteria for all to authenticated using (public.is_leadership()) with check (public.is_leadership());
create policy "point_rules_read_members" on public.point_rules for select to authenticated using (public.is_approved_member());
create policy "point_rules_manage_leadership" on public.point_rules for all to authenticated using (public.is_leadership()) with check (public.is_leadership());

-- Users see their own points/reports. Senior staff can review; leadership has full access.
create policy "points_read_own_or_senior" on public.point_transactions for select to authenticated
using (profile_id = auth.uid() or public.is_senior_or_higher());
create policy "points_manage_leadership" on public.point_transactions for all to authenticated
using (public.is_leadership()) with check (public.is_leadership());
create policy "reports_read_own_or_senior" on public.reports for select to authenticated
using (profile_id = auth.uid() or public.is_senior_or_higher());
create policy "reports_create_own" on public.reports for insert to authenticated
with check (profile_id = auth.uid() and public.is_approved_member());
create policy "reports_update_senior" on public.reports for update to authenticated
using (public.is_senior_or_higher()) with check (public.is_senior_or_higher());
create policy "reports_delete_leadership" on public.reports for delete to authenticated
using (public.is_leadership());
create policy "audit_read_leadership" on public.audit_log for select to authenticated using (public.is_leadership());
create policy "audit_insert_authenticated" on public.audit_log for insert to authenticated with check (actor_id = auth.uid());

-- IMPORTANT: create the first leadership account manually after its user profile exists:
-- update public.profiles set access_level='leadership', application_status='approved'
-- where discord_id = 'DISCORD_USER_ID';
