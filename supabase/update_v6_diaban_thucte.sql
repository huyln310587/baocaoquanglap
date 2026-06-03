-- Cập nhật V6: thêm Địa bàn phát sinh thực tế cho bảng daily_reports.
-- Chạy file này trong Supabase SQL Editor nếu anh đã chạy database từ bản cũ rồi.

alter table public.daily_reports
add column if not exists report_area text;

alter table public.daily_reports drop constraint if exists daily_reports_report_area_check;
alter table public.daily_reports
add constraint daily_reports_report_area_check
check (report_area in ('Ka Đơn', 'Ka Đô', 'Proh', 'Quảng Lập', 'Địa bàn khác') or report_area is null);

create index if not exists idx_daily_reports_report_area on public.daily_reports(report_area);

-- Gán tạm địa bàn phát sinh cho dữ liệu cũ theo địa bàn nhân viên, để dữ liệu cũ không bị trống.
-- Từ sau bản V6, khi nhập số liệu mới, anh chọn trực tiếp địa bàn phát sinh thực tế trên web.
update public.daily_reports r
set report_area = e.area
from public.employees e
where r.employee_id = e.id
  and r.report_area is null;
