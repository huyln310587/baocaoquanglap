-- Cập nhật V10: tách Gia Hạn khỏi nhập liệu nhân viên.
-- Gia Hạn được nhập theo Khu vực Quản lý: Tổng Gia hạn, Đã Thu, Còn tồn, Tỉ lệ %.
-- Chạy file này trong Supabase SQL Editor.

create extension if not exists "pgcrypto";

create table if not exists public.area_renewals (
  id uuid primary key default gen_random_uuid(),
  target_month text not null,
  area text not null check (area in ('Ka Đơn', 'Ka Đô', 'Proh', 'Quảng Lập')),
  total_renewal integer not null default 0 check (total_renewal >= 0),
  collected integer not null default 0 check (collected >= 0),
  note text,
  created_at timestamp with time zone not null default now(),
  unique (target_month, area)
);

create index if not exists idx_area_renewals_month_area
on public.area_renewals(target_month, area);

alter table public.area_renewals enable row level security;

drop policy if exists "area_renewals_select_authenticated" on public.area_renewals;
drop policy if exists "area_renewals_insert_authenticated" on public.area_renewals;
drop policy if exists "area_renewals_update_authenticated" on public.area_renewals;
drop policy if exists "area_renewals_delete_authenticated" on public.area_renewals;

create policy "area_renewals_select_authenticated"
on public.area_renewals
for select
to authenticated
using (true);

create policy "area_renewals_insert_authenticated"
on public.area_renewals
for insert
to authenticated
with check (true);

create policy "area_renewals_update_authenticated"
on public.area_renewals
for update
to authenticated
using (true)
with check (true);

create policy "area_renewals_delete_authenticated"
on public.area_renewals
for delete
to authenticated
using (true);

-- Không tự chuyển dữ liệu Gia hạn cũ từ daily_reports sang bảng mới để tránh sai thực tế.
-- Anh nhập lại Tổng Gia hạn và Đã Thu tại menu Gia hạn theo đúng Khu vực Quản lý.
