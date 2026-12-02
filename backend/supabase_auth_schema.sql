-- Nexora Authentication & Authorization Schema for Supabase
-- Run this in your Supabase SQL Editor

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  employee_id text unique,
  role text not null default 'employee' check (role in ('admin', 'manager', 'employee')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Helper function to read current user's role without recursive RLS lookup
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Users can read their own profile; admins & managers can read all profiles
drop policy if exists "Users can view own profile or admins view all" on public.profiles;
create policy "Users can view own profile or admins view all"
on public.profiles
for select
using (
  auth.uid() = id
  or public.current_user_role() in ('admin', 'manager')
);

-- Users can update their own full_name / employee_id; admins can update any profile/role
drop policy if exists "Users can update own profile or admin updates any" on public.profiles;
create policy "Users can update own profile or admin updates any"
on public.profiles
for update
using (
  auth.uid() = id
  or public.current_user_role() = 'admin'
)
with check (
  (auth.uid() = id and role = public.current_user_role())
  or public.current_user_role() = 'admin'
);

-- Allow users to insert their own profile row
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
on public.profiles
for insert
with check (auth.uid() = id);

-- Automatically create a profile row whenever a new user signs up in auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data ->> 'role', 'employee');
  if requested_role not in ('admin', 'manager', 'employee') then
    requested_role := 'employee';
  end if;

  insert into public.profiles (id, full_name, employee_id, role, created_at)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data ->> 'employee_id', ''),
    requested_role,
    now()
  )
  on conflict (id) do update
  set
    full_name = excluded.full_name,
    employee_id = coalesce(excluded.employee_id, public.profiles.employee_id),
    role = excluded.role;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
