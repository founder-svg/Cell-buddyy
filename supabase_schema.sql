-- Run this in Supabase Dashboard -> SQL Editor -> New Query -> Run

create table if not exists public.phone_locks (
  id text primary key,
  enrollment_code text unique not null,
  customer_name text not null,
  customer_phone text not null,
  device_brand text not null default 'Android',
  device_model text not null default 'Smartphone',
  lock_key text not null,
  master_pin text not null,
  lock_status text not null default 'ACTIVE_UNLOCKED',
  next_due_date text not null default '',
  due_amount numeric not null default 0,
  pre_due_reminders_sent integer not null default 0,
  post_due_reminders_sent integer not null default 0,
  store_name text not null default 'Cell Buddyy Mobile Hub',
  store_phone text not null default '+91 98250 44110',
  store_upi text not null default 'cellbuddyy@hdfcbank',
  lock_message text not null default '',
  last_heartbeat timestamptz,
  tamper_alert text not null default '',
  is_device_owner boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.phone_locks add column if not exists last_heartbeat timestamptz;
alter table public.phone_locks add column if not exists tamper_alert text not null default '';
alter table public.phone_locks add column if not exists is_device_owner boolean not null default false;

alter table public.phone_locks enable row level security;

drop policy if exists "Allow CRM and APK access" on public.phone_locks;
create policy "Allow CRM and APK access"
  on public.phone_locks
  for all
  using (true)
  with check (true);
