-- Cập nhật V20: đảm bảo bảng area_renewals có cột collected.
-- collected = Đã Thu có tiền của Khu vực Quản lý.
-- Phiếu Gia hạn theo nhân viên nằm ở bảng renewal_employee_collections và KHÔNG cộng vào collected.

alter table public.area_renewals
add column if not exists collected integer not null default 0 check (collected >= 0);
