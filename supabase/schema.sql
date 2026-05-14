-- SC React App: Supabase schema (no seed data)
-- Run in Supabase SQL editor (Project: SQL -> New query).

-- Extensions
create extension if not exists pgcrypto;

-- Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  last_name text,
  phone text,
  avatar_url text,
  date_of_birth date,
  address text,
  city text,
  postcode text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- Helpers (depends on profiles)
create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = uid), false);
$$;

-- Accounts
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  account_number text,
  iban text,
  sort_code text,
  balance numeric not null default 0,
  available numeric not null default 0,
  color text,
  interest_rate numeric,
  maturity_date date,
  frozen boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists accounts_user_id_idx on public.accounts(user_id);

-- Create minimal default accounts for a user (0 balance).
-- Safe to call multiple times; inserts only if the user has zero accounts.
create or replace function public.create_default_accounts_for_user(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  acct_count int;
  sort_code text := '60-16-13';
  curr_no text;
  sav_no text;
begin
  if target_user_id is null then
    raise exception 'target_user_id is required';
  end if;

  select count(*) into acct_count from public.accounts where user_id = target_user_id;
  if acct_count > 0 then
    return;
  end if;

  curr_no := lpad((floor(random() * 100000000))::int::text, 8, '0');
  sav_no  := lpad((floor(random() * 100000000))::int::text, 8, '0');

  insert into public.accounts (user_id, type, account_number, iban, sort_code, balance, available, color)
  values
    (target_user_id, 'Checking Account', curr_no, 'GB29 NWBK 6016 13' || curr_no, sort_code, 0, 0, '#1565c0'),
    (target_user_id, 'Savings Account',  sav_no,  'GB29 NWBK 6016 13' || sav_no,  sort_code, 0, 0, '#2e7d32');
end;
$$;

-- Transactions
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  name text not null,
  reference text,
  amount numeric not null,
  type text,
  category text,
  created_at timestamptz not null default now()
);

create index if not exists transactions_user_id_idx on public.transactions(user_id);
create index if not exists transactions_account_id_idx on public.transactions(account_id);
create index if not exists transactions_created_at_idx on public.transactions(created_at desc);

-- Bills
create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  payee text not null,
  category text,
  amount numeric not null,
  due_date date,
  status text not null default 'Scheduled',
  reference text,
  created_at timestamptz not null default now()
);

create index if not exists bills_user_id_idx on public.bills(user_id);

-- Standing Orders
create table if not exists public.standing_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  payee text not null,
  reference text,
  amount numeric not null,
  frequency text not null default 'Monthly',
  next_date date,
  status text not null default 'Active',
  created_at timestamptz not null default now()
);

create index if not exists standing_orders_user_id_idx on public.standing_orders(user_id);

-- Cards
create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  card_type text not null default 'Visa Debit',
  last_four text,
  expiry text,
  frozen boolean not null default false,
  spending_limit numeric not null default 2000,
  daily_atm_limit numeric not null default 500,
  created_at timestamptz not null default now()
);

create index if not exists cards_user_id_idx on public.cards(user_id);

-- Support chat
create table if not exists public.support_tickets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  status text not null default 'open',
  updated_at timestamptz not null default now(),
  closed_at timestamptz
);

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  sender_id uuid,
  sender_role text not null check (sender_role in ('user', 'admin')),
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists support_messages_user_id_idx on public.support_messages(user_id);
create index if not exists support_messages_created_at_idx on public.support_messages(created_at asc);

-- Trigger: create profile row on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, first_name, last_name)
  values (
    new.id,
    nullif(new.raw_user_meta_data->>'first_name', ''),
    nullif(new.raw_user_meta_data->>'last_name', '')
  )
  on conflict (id) do nothing;

  -- Also create the two default accounts at 0 balance.
  perform public.create_default_accounts_for_user(new.id);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.transactions enable row level security;
alter table public.bills enable row level security;
alter table public.standing_orders enable row level security;
alter table public.cards enable row level security;
alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;

-- ── Helper: read is_admin from JWT app_metadata (no DB round-trip, no recursion)
-- app_metadata can only be set by the service role — users cannot fake it.
create or replace function public.jwt_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (current_setting('request.jwt.claims', true)::jsonb -> 'app_metadata' ->> 'is_admin')::boolean,
    false
  );
$$;

-- Profiles policies
drop policy if exists "profiles_read_own" on public.profiles;
create policy "profiles_read_own"
on public.profiles for select
using (id = auth.uid() or public.jwt_is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
on public.profiles for insert
with check (id = auth.uid() or public.jwt_is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles for update
using (id = auth.uid() or public.jwt_is_admin())
with check (id = auth.uid() or public.jwt_is_admin());

drop policy if exists "profiles_delete_admin" on public.profiles;
create policy "profiles_delete_admin"
on public.profiles for delete
using (public.jwt_is_admin());

-- Generic per-user policies (no recursive DB calls — JWT only)
do $$
declare
  tbl text;
begin
  foreach tbl in array array['accounts','transactions','bills','standing_orders','cards','support_tickets','support_messages']
  loop
    execute format('drop policy if exists "%1$s_select_own" on public.%1$s;', tbl);
    execute format('create policy "%1$s_select_own" on public.%1$s for select using (user_id = auth.uid() or public.jwt_is_admin());', tbl);

    execute format('drop policy if exists "%1$s_insert_own" on public.%1$s;', tbl);
    execute format('create policy "%1$s_insert_own" on public.%1$s for insert with check (user_id = auth.uid() or public.jwt_is_admin());', tbl);

    execute format('drop policy if exists "%1$s_update_own" on public.%1$s;', tbl);
    execute format('create policy "%1$s_update_own" on public.%1$s for update using (user_id = auth.uid() or public.jwt_is_admin()) with check (user_id = auth.uid() or public.jwt_is_admin());', tbl);

    execute format('drop policy if exists "%1$s_delete_own" on public.%1$s;', tbl);
    execute format('create policy "%1$s_delete_own" on public.%1$s for delete using (user_id = auth.uid() or public.jwt_is_admin());', tbl);
  end loop;
end $$;

-- Admin RPC: delete auth user (requires caller to be admin)
create or replace function public.admin_delete_auth_user(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'not authorized';
  end if;

  -- delete from auth triggers cascade into profiles and then to user-owned tables
  delete from auth.users where id = target_user_id;
end;
$$;

-- =========================================================================
-- ⚡️ REALTIME CONFIGURATION
-- =========================================================================
-- You MUST run this so Supabase broadcasts changes to the React app!
begin;
  drop publication if exists supabase_realtime;
  create publication supabase_realtime;
commit;

alter publication supabase_realtime add table profiles;
alter publication supabase_realtime add table accounts;
alter publication supabase_realtime add table transactions;
alter publication supabase_realtime add table cards;
alter publication supabase_realtime add table support_tickets;
alter publication supabase_realtime add table support_messages;
