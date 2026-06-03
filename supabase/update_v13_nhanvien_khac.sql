-- Cập nhật V13: thêm nhóm nhân viên "Khác" ngoài 4 khu vực quản lý.
-- Mục này dùng cho nhân viên không thuộc Ka Đơn/Ka Đô/Proh/Quảng Lập nhưng có phát triển dịch vụ trên 4 khu vực.

-- Cho phép tài khoản/profile có khu vực Khác nếu cần.
alter table public.profiles drop constraint if exists profiles_area_check;
alter table public.profiles
add constraint profiles_area_check
check (area in ('Ka Đơn', 'Ka Đô', 'Proh', 'Quảng Lập', 'Khác') or area is null);

-- Cho phép nhân viên thuộc nhóm Khác.
alter table public.employees drop constraint if exists employees_area_check;
alter table public.employees
add constraint employees_area_check
check (area in ('Ka Đơn', 'Ka Đô', 'Proh', 'Quảng Lập', 'Khác'));

-- Lưu ý: các bảng Gia hạn và Địa bàn phát sinh PTM vẫn chỉ dùng 4 khu vực chính, không thêm Khác.
