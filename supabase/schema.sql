-- Database cho web: Báo cáo số liệu VNPT Địa bàn Quảng Lập
-- Bản V4: có Supabase Auth, quy đổi phát triển mới tính ngược từ tổng quy đổi.
-- Chạy toàn bộ file này trong Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- 1) Hồ sơ tài khoản đăng nhập Supabase Auth
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'staff' check (role in ('admin', 'manager', 'staff')),
  department text check (department in ('Kỹ thuật', 'Kinh doanh') or department is null),
  area text check (area in ('Ka Đơn', 'Ka Đô', 'Proh', 'Quảng Lập', 'Quảng Lập/Proh', 'Khác') or area is null),
  created_at timestamp with time zone not null default now()
);

-- Tự tạo profile khi tạo tài khoản mới.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', new.email),
    coalesce(new.raw_user_meta_data ->> 'role', 'staff')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- 2) Nhân viên địa bàn
create table if not exists employees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  phone text,
  department text not null check (department in ('Kỹ thuật', 'Kinh doanh')),
  area text not null check (area in ('Ka Đơn', 'Ka Đô', 'Proh', 'Quảng Lập', 'Quảng Lập/Proh', 'Khác')),
  role text not null default 'staff' check (role in ('admin', 'manager', 'staff')),
  active boolean not null default true,
  created_at timestamp with time zone not null default now()
);

-- Nếu đã từng chạy bản cũ, cập nhật thêm cột/ràng buộc mới.
alter table employees add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table employees drop constraint if exists employees_role_check;
alter table employees add constraint employees_role_check check (role in ('admin', 'manager', 'staff'));

-- 3) Số liệu hằng ngày
create table if not exists daily_reports (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id) on delete cascade,
  report_date date not null,
  report_area text check (report_area in ('Ka Đơn', 'Ka Đô', 'Proh', 'Quảng Lập', 'Địa bàn khác') or report_area is null),
  fiber integer not null default 0 check (fiber >= 0),
  mytv integer not null default 0 check (mytv >= 0),
  mesh integer not null default 0 check (mesh >= 0),
  camera integer not null default 0 check (camera >= 0),
  renewal integer not null default 0 check (renewal >= 0),
  payment integer not null default 0 check (payment >= 0),
  note text,
  created_at timestamp with time zone not null default now()
);

-- 4) Chỉ tiêu tháng
create table if not exists monthly_targets (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id) on delete cascade,
  target_month text not null,
  development_target double precision not null default 0 check (development_target >= 0),
  fiber_target double precision not null default 0 check (fiber_target >= 0),
  mytv_target double precision not null default 0 check (mytv_target >= 0),
  mesh_target double precision not null default 0 check (mesh_target >= 0),
  camera_target double precision not null default 0 check (camera_target >= 0),
  renewal_target integer not null default 0 check (renewal_target >= 0),
  payment_target integer not null default 0 check (payment_target >= 0),
  created_at timestamp with time zone not null default now(),
  unique (employee_id, target_month)
);


-- Nếu đã từng chạy bản V3 hoặc bản cũ, bổ sung cột Tổng quy đổi PTM.
alter table monthly_targets add column if not exists development_target double precision not null default 0 check (development_target >= 0);
alter table monthly_targets alter column fiber_target type double precision using fiber_target::double precision;
alter table monthly_targets alter column mytv_target type double precision using mytv_target::double precision;
alter table monthly_targets alter column mesh_target type double precision using mesh_target::double precision;
alter table monthly_targets alter column camera_target type double precision using camera_target::double precision;

create index if not exists idx_profiles_role on profiles(role);
create index if not exists idx_employees_user_id on employees(user_id);
-- Bản V6: bổ sung địa bàn phát sinh thực tế cho báo cáo hằng ngày.
alter table daily_reports add column if not exists report_area text;
alter table daily_reports drop constraint if exists daily_reports_report_area_check;
alter table daily_reports add constraint daily_reports_report_area_check check (report_area in ('Ka Đơn', 'Ka Đô', 'Proh', 'Quảng Lập', 'Địa bàn khác') or report_area is null);

create index if not exists idx_daily_reports_report_date on daily_reports(report_date);
create index if not exists idx_daily_reports_employee_id on daily_reports(employee_id);
create index if not exists idx_daily_reports_report_area on daily_reports(report_area);
create index if not exists idx_monthly_targets_month on monthly_targets(target_month);
-- 5) Gia Hạn riêng theo Khu vực Quản lý
create table if not exists area_renewals (
  id uuid primary key default gen_random_uuid(),
  target_month text not null,
  area text not null check (area in ('Ka Đơn', 'Ka Đô', 'Proh', 'Quảng Lập')),
  total_renewal integer not null default 0 check (total_renewal >= 0),
  collected integer not null default 0 check (collected >= 0),
  note text,
  created_at timestamp with time zone not null default now(),
  unique (target_month, area)
);

create index if not exists idx_area_renewals_month_area on area_renewals(target_month, area);

-- 5a) Phiếu thu Gia Hạn theo từng nhân viên trong Khu vực Quản lý
create table if not exists renewal_employee_collections (
  id uuid primary key default gen_random_uuid(),
  target_month text not null,
  area text not null check (area in ('Ka Đơn', 'Ka Đô', 'Proh', 'Quảng Lập')),
  employee_id uuid references employees(id) on delete set null,
  employee_name text not null,
  employee_area text,
  collected integer not null default 0 check (collected >= 0),
  note text,
  created_at timestamp with time zone not null default now()
);

create index if not exists idx_renewal_employee_collections_month_area on renewal_employee_collections(target_month, area);
create index if not exists idx_renewal_employee_collections_employee on renewal_employee_collections(employee_id);

-- 5b) Chỉ tiêu dịch vụ chung toàn Địa bàn Quảng Lập
create table if not exists area_service_targets (
  id uuid primary key default gen_random_uuid(),
  target_month text not null unique,
  fiber_target double precision not null default 0 check (fiber_target >= 0),
  mytv_target double precision not null default 0 check (mytv_target >= 0),
  mesh_target double precision not null default 0 check (mesh_target >= 0),
  camera_target double precision not null default 0 check (camera_target >= 0),
  note text,
  created_at timestamp with time zone not null default now()
);

create index if not exists idx_area_service_targets_month on area_service_targets(target_month);

-- 6) Bật RLS và cho phép tài khoản đã đăng nhập đọc/ghi.
-- Giai đoạn này bảo vệ bằng đăng nhập. Khi dùng chính thức nhiều cấp, có thể siết policy theo role chặt hơn.
alter table profiles enable row level security;
alter table employees enable row level security;
alter table daily_reports enable row level security;
alter table monthly_targets enable row level security;
alter table area_renewals enable row level security;
alter table renewal_employee_collections enable row level security;
alter table area_service_targets enable row level security;

-- Xóa policy cũ nếu có.
drop policy if exists "profiles_select_authenticated" on profiles;
drop policy if exists "profiles_insert_own" on profiles;
drop policy if exists "profiles_update_own_or_admin" on profiles;
drop policy if exists "employees_select_authenticated" on employees;
drop policy if exists "employees_insert_authenticated" on employees;
drop policy if exists "employees_update_authenticated" on employees;
drop policy if exists "daily_reports_select_authenticated" on daily_reports;
drop policy if exists "daily_reports_insert_authenticated" on daily_reports;
drop policy if exists "daily_reports_update_authenticated" on daily_reports;
drop policy if exists "monthly_targets_select_authenticated" on monthly_targets;
drop policy if exists "monthly_targets_insert_authenticated" on monthly_targets;
drop policy if exists "monthly_targets_update_authenticated" on monthly_targets;
drop policy if exists "area_renewals_select_authenticated" on area_renewals;
drop policy if exists "area_renewals_insert_authenticated" on area_renewals;
drop policy if exists "area_renewals_update_authenticated" on area_renewals;
drop policy if exists "area_renewals_delete_authenticated" on area_renewals;
drop policy if exists "renewal_employee_collections_select_authenticated" on renewal_employee_collections;
drop policy if exists "renewal_employee_collections_insert_authenticated" on renewal_employee_collections;
drop policy if exists "renewal_employee_collections_update_authenticated" on renewal_employee_collections;
drop policy if exists "renewal_employee_collections_delete_authenticated" on renewal_employee_collections;
drop policy if exists "area_service_targets_select_authenticated" on area_service_targets;
drop policy if exists "area_service_targets_insert_authenticated" on area_service_targets;
drop policy if exists "area_service_targets_update_authenticated" on area_service_targets;
drop policy if exists "area_service_targets_delete_authenticated" on area_service_targets;

create policy "profiles_select_authenticated" on profiles
for select to authenticated using (true);

create policy "profiles_insert_own" on profiles
for insert to authenticated with check (auth.uid() = id);

create policy "profiles_update_own_or_admin" on profiles
for update to authenticated
using (
  auth.uid() = id
  or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
)
with check (
  auth.uid() = id
  or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);

create policy "employees_select_authenticated" on employees
for select to authenticated using (true);

create policy "employees_insert_authenticated" on employees
for insert to authenticated with check (true);

create policy "employees_update_authenticated" on employees
for update to authenticated using (true) with check (true);

create policy "daily_reports_select_authenticated" on daily_reports
for select to authenticated using (true);

create policy "daily_reports_insert_authenticated" on daily_reports
for insert to authenticated with check (true);

create policy "daily_reports_update_authenticated" on daily_reports
for update to authenticated using (true) with check (true);

create policy "monthly_targets_select_authenticated" on monthly_targets
for select to authenticated using (true);

create policy "monthly_targets_insert_authenticated" on monthly_targets
for insert to authenticated with check (true);

create policy "monthly_targets_update_authenticated" on monthly_targets
for update to authenticated using (true) with check (true);

create policy "area_renewals_select_authenticated" on area_renewals
for select to authenticated using (true);

create policy "area_renewals_insert_authenticated" on area_renewals
for insert to authenticated with check (true);

create policy "area_renewals_update_authenticated" on area_renewals
for update to authenticated using (true) with check (true);

create policy "area_renewals_delete_authenticated" on area_renewals
for delete to authenticated using (true);

create policy "renewal_employee_collections_select_authenticated" on renewal_employee_collections
for select to authenticated using (true);

create policy "renewal_employee_collections_insert_authenticated" on renewal_employee_collections
for insert to authenticated with check (true);

create policy "renewal_employee_collections_update_authenticated" on renewal_employee_collections
for update to authenticated using (true) with check (true);

create policy "renewal_employee_collections_delete_authenticated" on renewal_employee_collections
for delete to authenticated using (true);

create policy "area_service_targets_select_authenticated" on area_service_targets
for select to authenticated using (true);

create policy "area_service_targets_insert_authenticated" on area_service_targets
for insert to authenticated with check (true);

create policy "area_service_targets_update_authenticated" on area_service_targets
for update to authenticated using (true) with check (true);

create policy "area_service_targets_delete_authenticated" on area_service_targets
for delete to authenticated using (true);

-- 7) Dữ liệu mẫu có thể xóa sau khi thêm nhân viên thật.
insert into employees (name, phone, department, area, role, active)
values
  ('Kỹ thuật Ka Đơn', '', 'Kỹ thuật', 'Ka Đơn', 'staff', true),
  ('Kinh doanh Ka Đơn', '', 'Kinh doanh', 'Ka Đơn', 'staff', true),
  ('Kỹ thuật Ka Đô', '', 'Kỹ thuật', 'Ka Đô', 'staff', true),
  ('Kinh doanh Proh', '', 'Kinh doanh', 'Proh', 'staff', true),
  ('Quản lý Quảng Lập', '', 'Kinh doanh', 'Quảng Lập', 'admin', true)
on conflict do nothing;

-- Bản V8: cho phép xóa các dòng nhập trùng khi cập nhật lại số liệu trong ngày.
drop policy if exists "daily_reports_delete_authenticated" on daily_reports;
create policy "daily_reports_delete_authenticated" on daily_reports
for delete to authenticated using (true);

create index if not exists idx_daily_reports_employee_date on daily_reports(employee_id, report_date);
