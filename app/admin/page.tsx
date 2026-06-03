"use client";

import { BrandHeader } from "@/components/BrandHeader";
import { RoleGuard } from "@/components/RoleGuard";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { resetDemoData } from "@/lib/storage";
import { DEPARTMENTS, EMPLOYEE_AREAS, USER_ROLES, UserRole } from "@/lib/types";
import Link from "next/link";
import { useState } from "react";

export default function AdminPage() {
  const [message, setMessage] = useState("");
  const [accountMessage, setAccountMessage] = useState("");
  const [accountError, setAccountError] = useState("");
  const [creating, setCreating] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("123456");
  const [role, setRole] = useState<UserRole>("staff");
  const [department, setDepartment] = useState("");
  const [area, setArea] = useState("");

  function reset() {
    resetDemoData();
    setMessage("Đã khôi phục dữ liệu mẫu trên trình duyệt này.");
  }

  async function createAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAccountMessage("");
    setAccountError("");

    if (!isSupabaseConfigured || !supabase) {
      setAccountError("Chỉ tạo tài khoản được khi đã cấu hình Supabase.");
      return;
    }

    setCreating(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");

      const response = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          email,
          password,
          full_name: fullName || email,
          role,
          department: department || null,
          area: area || null,
        }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Không tạo được tài khoản.");

      setAccountMessage(`Đã tạo tài khoản ${email}. Mật khẩu đăng nhập: ${password}`);
      setFullName("");
      setEmail("");
      setPassword("123456");
      setRole("staff");
      setDepartment("");
      setArea("");
    } catch (error) {
      setAccountError(error instanceof Error ? error.message : "Không tạo được tài khoản.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <BrandHeader>
      <RoleGuard allowed={["admin", "manager"]}>
      <div className="mb-6">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-vnpt-700">Quản trị</p>
        <h2 className="mt-1 text-3xl font-black text-slate-950">Cấu hình hệ thống</h2>
        <p className="mt-2 text-slate-500">Admin tạo tài khoản đăng nhập cho nhân viên. Nhân viên không tự đăng ký ngoài trang đăng nhập.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-white bg-white p-6 shadow-sm ring-1 ring-slate-100">
          <h3 className="text-lg font-black text-slate-950">Tạo tài khoản đăng nhập</h3>
          <p className="mt-2 text-sm text-slate-500">
            Dùng mục này để cấp tài khoản cho nhân viên vào xem báo cáo. Quyền <span className="font-bold">Nhân viên</span> chỉ hiện các mục xem cơ bản.
          </p>

          <form onSubmit={createAccount} className="mt-5 grid gap-4">
            <label className="block text-sm font-semibold text-slate-700">
              Họ tên
              <input
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                placeholder="Ví dụ: Vũ Trường Giang"
                required
              />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Email đăng nhập
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                placeholder="ten@vnpt.vn"
                required
              />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Mật khẩu ban đầu
              <input
                type="text"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                placeholder="Tối thiểu 6 ký tự"
                required
                minLength={6}
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block text-sm font-semibold text-slate-700">
                Quyền
                <select
                  value={role}
                  onChange={(event) => setRole(event.target.value as UserRole)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                >
                  {USER_ROLES.map((item) => (
                    <option key={item} value={item}>
                      {item === "admin" ? "Quản trị" : item === "manager" ? "Quản lý" : "Nhân viên"}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-semibold text-slate-700">
                Bộ phận
                <select
                  value={department}
                  onChange={(event) => setDepartment(event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                >
                  <option value="">Không chọn</option>
                  {DEPARTMENTS.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-semibold text-slate-700">
                Khu vực/Nhóm
                <select
                  value={area}
                  onChange={(event) => setArea(event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                >
                  <option value="">Không chọn</option>
                  {EMPLOYEE_AREAS.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>

            <button
              disabled={creating}
              className="rounded-2xl bg-vnpt-600 px-5 py-3 text-sm font-black text-white shadow-sm transition hover:bg-vnpt-700 disabled:bg-slate-300"
            >
              {creating ? "Đang tạo tài khoản..." : "Tạo tài khoản cho nhân viên"}
            </button>
          </form>

          {accountMessage ? <p className="mt-4 rounded-2xl bg-emerald-50 p-3 text-sm font-bold text-emerald-700">{accountMessage}</p> : null}
          {accountError ? <p className="mt-4 rounded-2xl bg-red-50 p-3 text-sm font-bold text-red-700">{accountError}</p> : null}

          <div className="mt-5 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-100">
            <p className="font-black">Lưu ý khi đưa lên Vercel</p>
            <p className="mt-1">Để tạo tài khoản từ trang Admin, Vercel cần thêm biến môi trường <span className="font-mono font-bold">SUPABASE_SERVICE_ROLE_KEY</span>. Biến này không được có chữ <span className="font-mono">NEXT_PUBLIC</span>.</p>
          </div>
        </section>

        <section className="rounded-3xl border border-white bg-white p-6 shadow-sm ring-1 ring-slate-100">
          <h3 className="text-lg font-black text-slate-950">Trạng thái dữ liệu</h3>
          <div className="mt-4 rounded-2xl bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-500">Nguồn dữ liệu hiện tại</p>
            <p className="mt-2 text-2xl font-black text-slate-950">
              {isSupabaseConfigured ? "Supabase" : "Dữ liệu demo trên trình duyệt"}
            </p>
          </div>
          {!isSupabaseConfigured ? (
            <p className="mt-4 text-sm text-slate-600">
              Chưa cấu hình file .env.local nên web đang dùng dữ liệu mẫu lưu trong trình duyệt. Khi đưa vào dùng thật, hãy tạo Supabase rồi điền URL và Anon Key.
            </p>
          ) : (
            <p className="mt-4 text-sm text-emerald-700">Đã có cấu hình Supabase trong biến môi trường.</p>
          )}
          <button onClick={reset} className="mt-5 rounded-2xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">
            Khôi phục dữ liệu mẫu
          </button>
          {message ? <p className="mt-3 text-sm font-semibold text-vnpt-700">{message}</p> : null}
        </section>

        <section className="rounded-3xl border border-white bg-white p-6 shadow-sm ring-1 ring-slate-100 lg:col-span-2">
          <h3 className="text-lg font-black text-slate-950">Các bước vận hành</h3>
          <ol className="mt-4 grid gap-3 text-sm text-slate-700 md:grid-cols-2">
            <li><span className="font-bold">1.</span> Vào <Link className="font-bold text-vnpt-700" href="/employees">Nhân viên</Link> để thêm kỹ thuật và kinh doanh địa bàn.</li>
            <li><span className="font-bold">2.</span> Vào <Link className="font-bold text-vnpt-700" href="/targets">Chỉ tiêu</Link> để đặt chỉ tiêu tháng.</li>
            <li><span className="font-bold">3.</span> Vào <Link className="font-bold text-vnpt-700" href="/input">Nhập PTM</Link> để nhập Fiber, MyTV, Mesh, Camera hằng ngày.</li>
            <li><span className="font-bold">4.</span> Vào <Link className="font-bold text-vnpt-700" href="/reports">Báo cáo</Link> để xem chi tiết phát triển mới.</li>
            <li><span className="font-bold">5.</span> Vào <Link className="font-bold text-vnpt-700" href="/renewals">Gia hạn</Link> để nhập Tổng Gia hạn và Đã Thu theo Khu vực Quản lý.</li>
            <li><span className="font-bold">6.</span> Tạo tài khoản cho nhân viên tại trang này, cấp quyền <span className="font-bold">Nhân viên</span> để xem báo cáo.</li>
          </ol>
        </section>
      </div>
          </RoleGuard>
    </BrandHeader>
  );
}
