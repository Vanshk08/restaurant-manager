-- Run this SQL in your Supabase Dashboard -> SQL Editor

-- 1. Restaurant Profile (1 per authenticated account)
create table if not exists public.restaurant_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  manager_name text not null default 'Manager',
  restaurant_name text not null default 'BiteFlow',
  subtitle text not null default 'Restaurant Management System',
  address text not null default '',
  phone text not null default '',
  gstin text not null default '',
  fssai text not null default '',
  updated_at timestamptz not null default now()
);

-- 2. Menu Items
create table if not exists public.menu_items (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null,
  price numeric not null check (price > 0),
  description text not null default '',
  is_veg boolean not null default true,
  available boolean not null default true,
  prep_time text not null default '12-15 min',
  badge text,
  image text not null default '',
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 3. Dining Tables
create table if not exists public.dining_tables (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  number text not null,
  capacity integer not null default 4,
  zone text not null default 'Main Hall',
  status text not null default 'Available',
  current_order_id text,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 4. Orders
create table if not exists public.orders (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  bill_number text not null,
  table_number text not null,
  customer_name text not null default '',
  items jsonb not null default '[]'::jsonb,
  subtotal numeric not null default 0,
  discount numeric not null default 0,
  discount_percent numeric not null default 0,
  flat_discount numeric not null default 0,
  tax numeric not null default 0,
  total numeric not null default 0,
  status text not null default 'Pending',
  payment_status text not null default 'Pending',
  payment_method text,
  priority text not null default 'Normal',
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  primary key (user_id, id)
);

-- Enable Row Level Security (RLS)
alter table public.restaurant_profiles enable row level security;
alter table public.menu_items enable row level security;
alter table public.dining_tables enable row level security;
alter table public.orders enable row level security;

-- Policies: each signed-in user can only access their own data
create policy "Users manage own restaurant profile"
  on public.restaurant_profiles
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own menu items"
  on public.menu_items
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own dining tables"
  on public.dining_tables
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own orders"
  on public.orders
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
