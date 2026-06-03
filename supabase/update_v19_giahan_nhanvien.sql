-- Cập nhật V19: thêm phiếu thu Gia Hạn theo từng nhân viên trong từng Khu vực Quản lý.
-- Chạy trong Supabase SQL Editor.

create table if not exists public.renewal_employee_collections (
  id uuid primary key default gen_random_uuid(),
  target_month text not null,
  area text not null check (area in ('Ka Đơn', 'Ka Đô', 'Proh', 'Quảng Lập')),
  employee_id uuid references public.employees(id) on delete set null,
  employee_name text not null,
  employee_area text,
  collected integer not null default 0 check (collected >= 0),
  note text,
  created_at timestamp with time zone not null default now()
);

create index if not exists idx_renewal_employee_collections_month_area
  on public.renewal_employee_collections(target_month, area);

create index if not exists idx_renewal_employee_collections_employee
  on public.renewal_employee_collections(employee_id);

alter table public.renewal_employee_collections enable row level security;

drop policy if exists "renewal_employee_collections_select_authenticated" on public.renewal_employee_collections;
drop policy if exists "renewal_employee_collections_insert_authenticated" on public.renewal_employee_collections;
drop policy if exists "renewal_employee_collections_update_authenticated" on public.renewal_employee_collections;
drop policy if exists "renewal_employee_collections_delete_authenticated" on public.renewal_employee_collections;

create policy "renewal_employee_collections_select_authenticated"
on public.renewal_employee_collections
for select
to authenticated
using (true);

create policy "renewal_employee_collections_insert_authenticated"
on public.renewal_employee_collections
for insert
to authenticated
with check (true);

create policy "renewal_employee_collections_update_authenticated"
on public.renewal_employee_collections
for update
to authenticated
using (true)
with check (true);

create policy "renewal_employee_collections_delete_authenticated"
on public.renewal_employee_collections
for delete
to authenticated
using (true);
