-- Run this once in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  category text not null check (category in ('Clothing', 'Shoes', 'Jewelry', 'Furniture', 'Collectible', 'Other')),
  price numeric(12, 2) check (price is null or price >= 0),
  photos_done boolean not null default false,
  listed boolean not null default false,
  sold boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.inventory_items enable row level security;

revoke all on table public.inventory_items from anon, public;
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.inventory_items to authenticated;

drop policy if exists "Owners can read their inventory" on public.inventory_items;
create policy "Owners can read their inventory"
  on public.inventory_items for select to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists "Owners can add their inventory" on public.inventory_items;
create policy "Owners can add their inventory"
  on public.inventory_items for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "Owners can update their inventory" on public.inventory_items;
create policy "Owners can update their inventory"
  on public.inventory_items for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "Owners can delete their inventory" on public.inventory_items;
create policy "Owners can delete their inventory"
  on public.inventory_items for delete to authenticated
  using (owner_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'inventory-photos',
  'inventory-photos',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Owners can read their inventory photos" on storage.objects;
create policy "Owners can read their inventory photos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'inventory-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Owners can upload their inventory photos" on storage.objects;
create policy "Owners can upload their inventory photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'inventory-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Owners can update their inventory photos" on storage.objects;
create policy "Owners can update their inventory photos"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'inventory-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'inventory-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Owners can delete their inventory photos" on storage.objects;
create policy "Owners can delete their inventory photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'inventory-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
