-- Cập nhật V15: cho phép nhập PTM ở địa bàn khác ngoài 4 khu vực chính.
-- Áp dụng cho cột daily_reports.report_area.

alter table public.daily_reports
add column if not exists report_area text;

alter table public.daily_reports
alter column report_area type text;

-- Xóa các ràng buộc cũ của report_area nếu trước đó chỉ cho 4 khu vực.
do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'daily_reports'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%report_area%'
  loop
    execute format('alter table public.daily_reports drop constraint if exists %I', constraint_name);
  end loop;
end $$;

alter table public.daily_reports
add constraint daily_reports_report_area_check
check (report_area in ('Ka Đơn', 'Ka Đô', 'Proh', 'Quảng Lập', 'Địa bàn khác') or report_area is null);
