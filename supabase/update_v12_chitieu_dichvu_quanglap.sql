-- Cập nhật V12: thêm bảng Chỉ tiêu Địa bàn Quảng Lập theo dịch vụ.
-- Dùng để nhập chỉ tiêu chung toàn Địa bàn Quảng Lập: Fiber, MyTV, Mesh, Camera.
-- Chạy file này trong Supabase SQL Editor.

create extension if not exists "pgcrypto";

create table if not exists public.area_service_targets (
  id uuid primary key default gen_random_uuid(),
  target_month text not null unique,
  fiber_target double precision not null default 0 check (fiber_target >= 0),
  mytv_target double precision not null default 0 check (mytv_target >= 0),
  mesh_target double precision not null default 0 check (mesh_target >= 0),
  camera_target double precision not null default 0 check (camera_target >= 0),
  note text,
  created_at timestamp with time zone not null default now()
);

create index if not exists idx_area_service_targets_month
on public.area_service_targets(target_month);

alter table public.area_service_targets enable row level security;

drop policy if exists "area_service_targets_select_authenticated" on public.area_service_targets;
drop policy if exists "area_service_targets_insert_authenticated" on public.area_service_targets;
drop policy if exists "area_service_targets_update_authenticated" on public.area_service_targets;
drop policy if exists "area_service_targets_delete_authenticated" on public.area_service_targets;

create policy "area_service_targets_select_authenticated"
on public.area_service_targets
for select
to authenticated
using (true);

create policy "area_service_targets_insert_authenticated"
on public.area_service_targets
for insert
to authenticated
with check (true);

create policy "area_service_targets_update_authenticated"
on public.area_service_targets
for update
to authenticated
using (true)
with check (true);

create policy "area_service_targets_delete_authenticated"
on public.area_service_targets
for delete
to authenticated
using (true);
