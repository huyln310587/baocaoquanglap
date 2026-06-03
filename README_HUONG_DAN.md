# V23 - Background VNPT HEART rõ nét hơn

Bản này tăng độ rõ, độ sáng, độ tương phản và độ đậm của 2 hình nền VNPT HEART. Không cần chạy SQL Supabase mới.

Cách chạy:

```bash
npm.cmd install
npm.cmd run dev
```

Nhớ copy file `.env.local` đang chạy tốt sang cùng cấp với `package.json`.

# Báo cáo số liệu VNPT Địa bàn Quảng Lập

Đây là bản V2 của web báo cáo số liệu cho kỹ thuật địa bàn và kinh doanh địa bàn.

## Chức năng có sẵn

- Trang tổng quan số liệu tháng
- Nhập số liệu hằng ngày
- Quản lý nhân viên
- Đặt chỉ tiêu tháng
- Báo cáo theo nhân viên
- Báo cáo theo địa bàn
- Tính tỷ lệ % hoàn thành
- Xuất file CSV mở bằng Excel
- Chạy demo không cần Supabase
- Kết nối Supabase để lưu dữ liệu thật
- Đăng nhập email/mật khẩu bằng Supabase Auth
- Nút đăng xuất
- Hiển thị quyền: Quản trị / Quản lý / Nhân viên
- Ẩn một số menu theo quyền người dùng

## Dịch vụ theo dõi

- Fiber mới
- MyTV mới
- Mesh Wifi
- Camera
- Phiếu gia hạn
- Phiếu thanh toán

## Địa bàn

- Ka Đơn
- Ka Đô
- Proh
- Quảng Lập

## Cách chạy trên máy tính

Mở CMD/Terminal tại thư mục dự án, chạy:

```bash
npm install
npm run dev
```

Nếu PowerShell báo lỗi `npm.ps1 cannot be loaded`, dùng:

```bash
npm.cmd install
npm.cmd run dev
```

Sau đó mở:

```text
http://localhost:3000
```

## Cấu hình Supabase

### Bước 1: Tạo project Supabase

Vào Supabase, tạo project mới.

### Bước 2: Tạo bảng

Mở mục SQL Editor, copy toàn bộ nội dung file:

```text
supabase/schema.sql
```

Sau đó bấm **Run**.

### Bước 3: Tạo file môi trường

Đổi tên file:

```text
.env.local.example
```

thành:

```text
.env.local
```

Điền thông tin Supabase:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Sau đó tắt web đang chạy và chạy lại:

```bash
npm run dev
```

hoặc:

```bash
npm.cmd run dev
```

## Đăng nhập Supabase

Sau khi cấu hình `.env.local`, trang `/login` sẽ chuyển sang đăng nhập thật bằng email/mật khẩu.

Có 2 cách tạo tài khoản:

1. Tạo trực tiếp trong web bằng nút **Tạo tài khoản**.
2. Tạo trong Supabase: Authentication → Users → Add user.

Tài khoản tạo mới mặc định là quyền `staff`.

## Đổi tài khoản đầu tiên thành quyền quản trị

Sau khi tạo tài khoản đầu tiên, vào Supabase SQL Editor và chạy lệnh này, nhớ thay email bằng email của anh:

```sql
update profiles
set role = 'admin', full_name = 'Quản lý Quảng Lập'
where email = 'email-cua-anh@example.com';
```

Nếu muốn đặt quyền quản lý địa bàn:

```sql
update profiles
set role = 'manager'
where email = 'email-nhan-vien@example.com';
```

## Phân quyền giao diện hiện tại

- `admin`: thấy toàn bộ menu.
- `manager`: thấy tổng quan, nhập số liệu, báo cáo, nhân viên, chỉ tiêu.
- `staff`: thấy tổng quan, nhập số liệu, báo cáo.

Lưu ý: bản V2 đã có đăng nhập và ẩn menu theo quyền. Chính sách database hiện đang cho tài khoản đã đăng nhập đọc/ghi để dễ vận hành. Khi dùng chính thức nhiều nhân viên, có thể nâng cấp tiếp để khóa quyền chặt ở Supabase RLS.

## Đưa lên Vercel

1. Đưa thư mục này lên GitHub.
2. Vào Vercel, Import project.
3. Thêm 2 biến môi trường:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy.

## Bước nâng cấp tiếp theo

- Sửa/xóa số liệu đã nhập nhầm ngay trên web
- Mỗi nhân viên chỉ nhìn được số liệu của mình
- Quản lý địa bàn chỉ nhìn được địa bàn mình phụ trách
- Admin xem toàn bộ địa bàn
- Xuất Excel đẹp hơn
- Biểu đồ ngày/tuần/tháng
- Gửi báo cáo tự động về Telegram/Zalo nhóm

## Cấu hình nhanh `.env.local`

Bản sửa lỗi này đã có sẵn file `.env.local` ở thư mục gốc dự án.
Anh mở file đó và thay 2 dòng sau bằng thông tin Supabase của anh:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Lấy thông tin tại Supabase: `Project Settings → API / API Keys`.
Chỉ dùng `anon public key` hoặc `publishable key`, không dùng `service_role key`.
Sau khi sửa file `.env.local`, tắt Terminal bằng `Ctrl + C` rồi chạy lại:

```bash
npm.cmd run dev
```


## Quy đổi phát triển mới

Bản V3 đã thêm mục quy đổi trong phần Chỉ tiêu và Báo cáo:

- 1 Fiber = 2 MyTV = 3 Mesh/Camera.
- Công thức quy về Fiber tương đương: Fiber + MyTV/2 + Mesh/3 + Camera/3.
- Gia hạn và thanh toán vẫn giữ chỉ tiêu riêng, không tính vào quy đổi phát triển mới.

## Cập nhật V4 - Quy đổi tính ngược từ tổng quy đổi

Bản V4 đổi phần Chỉ tiêu như sau:

- Nhập một cột chính: `Tổng quy đổi PTM`.
- Web tự tính ngược ra tương đương:
  - Tổng quy đổi 10 = 10 Fiber
  - Tổng quy đổi 10 = 20 MyTV
  - Tổng quy đổi 10 = 30 Mesh
  - Tổng quy đổi 10 = 30 Camera
- Công thức thực hiện vẫn là: `Fiber + MyTV/2 + Mesh/3 + Camera/3`.
- Gia hạn và thanh toán vẫn là chỉ tiêu riêng.

Nếu anh đã chạy database từ bản cũ, vào Supabase SQL Editor và chạy file:

```text
supabase/update_v4_quydoi.sql
```

Sau đó tắt web rồi chạy lại:

```bash
npm.cmd run dev
```


## Cập nhật V6 - Địa bàn phát sinh thực tế

Bản V6 đã bỏ tỷ lệ % theo địa bàn và thêm trường **Địa bàn phát sinh thực tế** khi nhập số liệu. Báo cáo địa bàn chỉ thống kê số phát sinh theo nơi khách hàng phát sinh thực tế, không lấy theo địa bàn nhân viên đang phụ trách.

Nếu dùng Supabase từ bản cũ, chạy file `supabase/update_v6_diaban_thucte.sql` trong SQL Editor.

## Cập nhật V8 - Sửa số liệu đã nhập

Bản V8 cho phép chỉnh sửa số liệu theo ngày và nhân viên. Khi vào trang Nhập số liệu, chọn đúng ngày và nhân viên, hệ thống sẽ tự tải số liệu đã nhập trước đó lên các ô nhập. Sau khi sửa và bấm Cập nhật số liệu, hệ thống thay thế số cũ thay vì tạo thêm dòng cộng chồng.

Nếu đang dùng Supabase cũ, chạy thêm file `supabase/update_v8_sua_nhap_lieu.sql` trong SQL Editor.

## Cập nhật V10 - Gia Hạn theo Khu vực Quản lý

Bản V10 đã tách Gia Hạn khỏi trang Nhập PTM.

- Trang **Nhập PTM** chỉ nhập: Fiber, MyTV, Mesh, Camera.
- Trang **Gia hạn** dùng để nhập riêng theo **Khu vực Quản lý**.
- Gia Hạn gồm: **Tổng Gia hạn**, **Đã Thu**, **Còn tồn**, **Tỉ lệ %**.
- Còn tồn = Tổng Gia hạn - Đã Thu.
- Tỉ lệ % = Đã Thu / Tổng Gia hạn x 100.

Khi cập nhật từ bản cũ, chạy file SQL:

```sql
supabase/update_v10_giahan_khuvuc.sql
```

Không tự chuyển dữ liệu Gia hạn cũ từ bảng báo cáo nhân viên sang bảng mới để tránh sai thực tế. Anh nhập lại phần Gia Hạn tại menu **Gia hạn** theo đúng Khu vực Quản lý.


V13: Mục Nhân viên có thêm nhóm "Khác" ngoài 4 khu vực chính. Khi nhập PTM vẫn chọn địa bàn phát sinh thuộc 4 khu vực chính.

## Cập nhật V14 - Kiểm tra số liệu đã nhập

Bản V14 thêm bảng **Số liệu đã nhập trong tháng** ngay dưới form Nhập PTM.

- Chọn đúng **Ngày báo cáo** và **Nhân viên** thì web tự hiện số liệu đã lưu trên form.
- Có nút **Hôm nay** và **Hôm qua** để kiểm tra nhanh.
- Có nút **Sửa** để đưa dòng đã nhập lên form.
- Có nút **Xóa** để xóa dòng nhập nhầm.
- Sau khi lưu/cập nhật, form vẫn giữ số vừa lưu để đối chiếu.

Nếu nút Xóa báo lỗi quyền Supabase, chạy file:

```sql
supabase/update_v14_kiemtra_sua_xoa_nhaplieu.sql
```


## V15 - PTM ở địa bàn khác

- Trang Nhập PTM có thêm lựa chọn `Địa bàn khác` trong mục Địa bàn phát sinh PTM.
- Dùng cho Fiber/MyTV/Mesh/Camera phát triển ngoài 4 khu vực Ka Đơn, Ka Đô, Proh, Quảng Lập.
- Số liệu vẫn cộng cho nhân viên phát triển, nhưng không tính vào tỷ lệ hoàn thành chỉ tiêu 4 khu vực chính.
- Báo cáo theo địa bàn phát sinh sẽ có thêm dòng `Địa bàn khác` để theo dõi riêng.
- Cần chạy file `supabase/update_v15_ptm_dia_ban_khac.sql` nếu đang dùng Supabase.


## Cập nhật V16 - Tổng quan chỉ tính 4 khu vực

- 4 ô **Fiber mới / MyTV mới / Mesh Wifi / Camera** trong Tổng quan chỉ tính PTM thuộc 4 khu vực: **Ka Đơn, Ka Đô, Proh, Quảng Lập**.
- PTM ở **Địa bàn khác** không cộng vào các tổng này.
- PTM ở **Địa bàn khác** vẫn được theo dõi riêng ở ô **PTM địa bàn khác**.
- Không cần chạy SQL mới.


## Cập nhật V17 - Nhóm Quảng Lập/Proh

- Mục Nhân viên có thêm Khu vực/Nhóm: `Quảng Lập/Proh`.
- Dùng cho nhân viên/quản lý phụ trách chung 2 khu vực Quảng Lập và Proh.
- Khi nhập PTM, vẫn chọn `Địa bàn phát sinh PTM` cụ thể là `Quảng Lập` hoặc `Proh` để báo cáo không bị sai địa bàn.
- Chạy SQL: `supabase/update_v17_quanglap_proh.sql`.


## Cập nhật V20 - Tách Đã Thu có tiền và phiếu Gia hạn nhân viên

Bản V20 sửa phần Gia Hạn theo đúng thực tế:

- Tổng Gia hạn của Khu vực Quản lý nhập riêng.
- Đã Thu có tiền của Khu vực Quản lý nhập riêng.
- Còn tồn = Tổng Gia hạn - Đã Thu có tiền.
- Tỉ lệ thu = Đã Thu có tiền / Tổng Gia hạn.
- Phiếu Gia hạn theo nhân viên chỉ dùng để xếp hạng cá nhân, không cộng vào Đã Thu có tiền và không trừ Còn tồn.

Bản này không bắt buộc chạy SQL mới nếu anh đã dùng bản V10 trở lên, vì vẫn dùng cột `collected` trong bảng `area_renewals`.
