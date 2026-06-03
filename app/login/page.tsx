"use client";

import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export default function LoginPage() {
  const [name, setName] = useState("Quản lý Quảng Lập");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function redirectIfLoggedIn() {
      if (!isSupabaseConfigured || !supabase) return;
      const { data } = await supabase.auth.getSession();
      if (data.session) window.location.href = "/dashboard";
    }
    redirectIfLoggedIn();
  }, []);

  async function handleDemoLogin() {
    window.localStorage.setItem("vnpt_current_user", name || "Quản lý Quảng Lập");
    window.location.href = "/dashboard";
  }

  async function handleSupabaseLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      window.localStorage.setItem("vnpt_current_user", email);
      window.location.href = "/dashboard";
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không đăng nhập được. Vui lòng kiểm tra lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="vnpt-heart-bg flex min-h-screen items-center justify-center p-4">
      <section className="vnpt-page-content w-full max-w-md rounded-[2rem] border border-white vnpt-glass-card p-6 shadow-xl ring-1 ring-slate-100">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-vnpt-600 text-lg font-black text-white shadow-sm">
          VNPT
        </div>
        <h1 className="mt-5 text-center text-2xl font-black text-slate-950">Đăng nhập hệ thống báo cáo</h1>
        <p className="mt-2 text-center text-sm text-slate-500">Báo cáo số liệu VNPT Địa bàn Quảng Lập</p>

        {isSupabaseConfigured ? (
          <>
            <div className="mt-6 rounded-2xl bg-vnpt-50 p-4 text-center ring-1 ring-vnpt-100">
              <p className="text-sm font-black text-vnpt-700">Tài khoản do Admin cấp</p>
              <p className="mt-1 text-xs text-slate-600">Nhân viên không tự đăng ký. Quản trị vào mục Quản trị để tạo tài khoản đăng nhập.</p>
            </div>

            <form onSubmit={handleSupabaseLogin} className="mt-5 space-y-4">
              <label className="block text-sm font-semibold text-slate-700">
                Email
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
                Mật khẩu
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                  placeholder="Mật khẩu do Admin cấp"
                  required
                />
              </label>

              <button
                disabled={loading}
                className="w-full rounded-2xl bg-vnpt-600 px-4 py-3 font-bold text-white shadow-sm transition hover:bg-vnpt-700 disabled:bg-slate-300"
              >
                {loading ? "Đang đăng nhập..." : "Đăng nhập"}
              </button>
            </form>

            {message ? <p className="mt-4 rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">{message}</p> : null}
          </>
        ) : (
          <div className="mt-6 space-y-4">
            <label className="block text-sm font-semibold text-slate-700">
              Tên người dùng
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                placeholder="Nhập tên"
              />
            </label>
            <button
              onClick={handleDemoLogin}
              className="w-full rounded-2xl bg-vnpt-600 px-4 py-3 font-bold text-white shadow-sm transition hover:bg-vnpt-700"
            >
              Vào hệ thống demo
            </button>
            <p className="text-center text-xs text-slate-500">
              Chưa cấu hình Supabase nên hệ thống đang chạy chế độ demo bằng localStorage.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
