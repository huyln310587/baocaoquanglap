-- Cập nhật V8: cho phép sửa số liệu đã nhập theo nhân viên + ngày.
-- Chạy file này trong Supabase SQL Editor nếu anh đã dùng database từ bản V4/V5/V6.

-- 1) Bổ sung quyền xóa dòng báo cáo trùng.
-- Khi trước đó anh bấm lưu nhiều lần, hệ thống có thể có nhiều dòng cùng nhân viên/ngày.
-- Bản V8 sẽ gộp số đang có lên form, sau khi bấm Cập nhật sẽ giữ 1 dòng chính và xóa các dòng trùng còn lại.
drop policy if exists "daily_reports_delete_authenticated" on public.daily_reports;
create policy "daily_reports_delete_authenticated"
on public.daily_reports
for delete
to authenticated
using (true);

-- 2) Thêm index để tìm số liệu theo nhân viên/ngày nhanh hơn.
create index if not exists idx_daily_reports_employee_date
on public.daily_reports(employee_id, report_date);
