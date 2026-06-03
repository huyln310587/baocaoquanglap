-- Cập nhật V17: thêm nhóm nhân viên quản lý chung Quảng Lập/Proh.
-- Chạy file này trong Supabase SQL Editor nếu database đã có từ bản cũ.

-- Cho phép profile/tài khoản thuộc nhóm Quảng Lập/Proh nếu cần.
alter table public.profiles drop constraint if exists profiles_area_check;
alter table public.profiles add constraint profiles_area_check
check (area in ('Ka Đơn', 'Ka Đô', 'Proh', 'Quảng Lập', 'Quảng Lập/Proh', 'Khác') or area is null);

-- Cho phép nhân viên thuộc nhóm Quảng Lập/Proh.
alter table public.employees drop constraint if exists employees_area_check;
alter table public.employees add constraint employees_area_check
check (area in ('Ka Đơn', 'Ka Đô', 'Proh', 'Quảng Lập', 'Quảng Lập/Proh', 'Khác'));

-- Lưu ý:
-- Quảng Lập/Proh chỉ là nhóm quản lý của nhân viên.
-- Khi nhập PTM, vẫn chọn Địa bàn phát sinh PTM là Quảng Lập hoặc Proh để báo cáo đúng thực tế.
