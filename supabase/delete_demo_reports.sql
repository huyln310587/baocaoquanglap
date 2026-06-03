-- Xóa các dòng báo cáo mẫu nếu lỡ có trong database Supabase.
-- Chạy trong Supabase SQL Editor.

delete from public.daily_reports
where note ilike '%Dữ liệu mẫu%'
   or id::text in ('report-1', 'report-2', 'report-3');

select count(*) as remaining_reports
from public.daily_reports;
