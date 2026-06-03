-- Cập nhật V14: đảm bảo quyền xóa và index để trang Nhập PTM có thể sửa/xóa số liệu đã nhập.
-- Chạy file này nếu anh đi từ bản cũ trước V8. Nếu đã chạy schema mới thì vẫn chạy an toàn.

alter table public.daily_reports enable row level security;

drop policy if exists "daily_reports_delete_authenticated" on public.daily_reports;
create policy "daily_reports_delete_authenticated"
on public.daily_reports
for delete
to authenticated
using (true);

create index if not exists idx_daily_reports_employee_date
on public.daily_reports(employee_id, report_date);

create index if not exists idx_daily_reports_report_date
on public.daily_reports(report_date);
