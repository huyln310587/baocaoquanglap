"use client";

import Link from "next/link";
import { ReactNode, useEffect, useMemo, useState } from "react";
import { AuthGuard } from "@/components/AuthGuard";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { UserRole } from "@/lib/types";

const navItems = [
  { href: "/dashboard", label: "Tổng quan", roles: ["admin", "manager", "staff"] },
  { href: "/input", label: "Nhập PTM", roles: ["admin", "manager"] },
  { href: "/reports", label: "Báo cáo", roles: ["admin", "manager", "staff"] },
  { href: "/renewals", label: "Gia hạn", roles: ["admin", "manager"] },
  { href: "/employees", label: "Nhân viên", roles: ["admin", "manager"] },
  { href: "/targets", label: "Chỉ tiêu", roles: ["admin", "manager"] },
  { href: "/admin", label: "Quản trị", roles: ["admin"] },
] as const;

export function BrandHeader({ children }: { children: ReactNode }) {
  const [userLabel, setUserLabel] = useState("Người dùng");
  const [role, setRole] = useState<UserRole>("admin");

  useEffect(() => {
    async function loadUser() {
      if (!isSupabaseConfigured || !supabase) {
        setUserLabel(window.localStorage.getItem("vnpt_current_user") || "Quản lý Quảng Lập");
        setRole("admin");
        return;
      }

      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) return;

      const email = user.email || "Tài khoản VNPT";
      setUserLabel((user.user_metadata?.name as string) || email);

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .maybeSingle();

      if (profile?.full_name) setUserLabel(profile.full_name);
      if (profile?.role) setRole(profile.role as UserRole);
      else setRole((user.user_metadata?.role as UserRole) || "staff");
    }

    loadUser().catch(() => {
      setRole("staff");
    });
  }, []);

  const visibleNavItems = useMemo(
    () => navItems.filter((item) => (item.roles as readonly UserRole[]).includes(role)),
    [role]
  );

  async function logout() {
    window.localStorage.removeItem("vnpt_current_user");
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    window.location.href = "/login";
  }

  return (
    <AuthGuard>
      <div className="min-h-screen vnpt-heart-bg">
        <header className="sticky top-0 z-20 border-b border-white/60 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <Link href="/dashboard" className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-vnpt-600 text-sm font-black text-white shadow-sm">
                  VNPT
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.25em] text-vnpt-700">Địa bàn Quảng Lập</p>
                  <h1 className="text-lg font-bold text-slate-950 sm:text-xl">Báo cáo số liệu VNPT Địa bàn Quảng Lập</h1>
                </div>
              </Link>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between lg:justify-end">
                <div className="rounded-2xl bg-slate-50 px-3 py-2 text-sm text-slate-600 ring-1 ring-slate-100">
                  <span className="font-bold text-slate-900">{userLabel}</span>
                  <span className="ml-2 rounded-full bg-vnpt-50 px-2 py-1 text-xs font-black text-vnpt-700">
                    {role === "admin" ? "Quản trị" : role === "manager" ? "Quản lý" : "Nhân viên"}
                  </span>
                </div>
                <button
                  onClick={logout}
                  className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
                >
                  Đăng xuất
                </button>
              </div>
            </div>

            <nav className="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
              {visibleNavItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-vnpt-200 hover:bg-vnpt-50 hover:text-vnpt-700"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="vnpt-page-content mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </AuthGuard>
  );
}
