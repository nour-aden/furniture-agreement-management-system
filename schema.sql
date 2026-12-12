-- Phase 2 schema: customers, orders, order_images + private storage bucket.
-- Run once: Supabase Dashboard > SQL Editor > paste > Run.
create extension if not exists pgcrypto;

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  phone text not null check (char_length(btrim(phone)) between 5 and 30),
  phone_digits text generated always as (regexp_replace(phone, '\D', '', 'g')) stored,
  address text check (char_length(address) <= 300),
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),   -- registration date
  updated_at timestamptz not null default now(),
  constraint customers_phone_digits_key unique (phone_digits)  -- blocks duplicate customers
);
create index customers_name_idx on public.customers (lower(full_name));

create sequence public.order_number_seq start 1001;
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('ORD-' || nextval('public.order_number_seq')),
  customer_id uuid not null references public.customers (id) on delete restrict,
  category text not null check (category in ('wardrobe','bed','door','table','chair','other')),
  product_name text not null check (char_length(btrim(product_name)) between 2 and 120),
  description text check (char_length(description) <= 2000),
  measurements jsonb not null default '[]'::jsonb,   -- [{"label":"height","value":210}, ...]
  measure_unit text not null default 'cm' check (measure_unit in ('cm','m','in')),
  materials text check (char_length(materials) <= 300),
  colors text check (char_length(colors) <= 300),
  instructions text check (char_length(instructions) <= 2000),
  order_date date not null default current_date,
  expected_date date,
  status text not null default 'pending' check (status in ('pending','in_progress','completed','delivered','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_dates_check check (expected_date is null or expected_date >= order_date)
);
create index orders_customer_idx on public.orders (customer_id);
create index orders_status_idx on public.orders (status);
create index orders_created_idx on public.orders (created_at desc);

create table public.order_images (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null check (mime_type in ('image/jpeg','image/png','image/webp')),
  size_bytes integer not null check (size_bytes between 1 and 5242880),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index order_images_order_idx on public.order_images (order_id);

create trigger customers_updated before update on public.customers for each row execute function public.set_updated_at();
create trigger orders_updated before update on public.orders for each row execute function public.set_updated_at();
create trigger order_images_updated before update on public.order_images for each row execute function public.set_updated_at();

-- Security: RLS on, and NO policies => anon/authenticated (anyone holding the public key) get nothing.
-- Only the server, using the service_role key (bypasses RLS), reads/writes. The browser never talks to Supabase.
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_images enable row level security;
revoke all on public.customers, public.orders, public.order_images from anon, authenticated;
revoke all on sequence public.order_number_seq from anon, authenticated;

-- Private storage bucket (no public access, no storage policies => only the server can read/write).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('order-images', 'order-images', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
