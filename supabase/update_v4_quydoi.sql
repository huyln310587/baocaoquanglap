-- Cập nhật V4: thêm cột Tổng quy đổi PTM cho bảng chỉ tiêu.
-- Chạy file này trong Supabase SQL Editor nếu anh đã chạy database từ bản V2/V3 rồi.

alter table monthly_targets
add column if not exists development_target double precision not null default 0 check (development_target >= 0);

alter table monthly_targets alter column fiber_target type double precision using fiber_target::double precision;
alter table monthly_targets alter column mytv_target type double precision using mytv_target::double precision;
alter table monthly_targets alter column mesh_target type double precision using mesh_target::double precision;
alter table monthly_targets alter column camera_target type double precision using camera_target::double precision;

-- Nếu có dữ liệu cũ chưa có tổng quy đổi, tự tính tạm từ chỉ tiêu cũ:
-- Fiber + MyTV/2 + Mesh/3 + Camera/3
update monthly_targets
set development_target = fiber_target + mytv_target / 2 + mesh_target / 3 + camera_target / 3
where coalesce(development_target, 0) = 0
  and (fiber_target > 0 or mytv_target > 0 or mesh_target > 0 or camera_target > 0);
