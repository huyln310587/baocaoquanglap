"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { UserRole } from "@/lib/types";

export function RoleGuard({ allowed, children }: { allowed: UserRole[]; children: ReactNode }) {
  const [status, setStatus] = useState<"checking" | "allowed" | "denied">(
    isSupabaseConfigured ? "checking" : "allowed"
  );

  useEffect(() => {
    async function checkRole() {
      if (!isSupabaseConfigured || !supabase) {
        setStatus("allowed");
        return;
      }

      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!user) {
        window.location.href = "/login";
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      const role = (profile?.role || user.user_metadata?.role || "staff") as UserRole;
      setStatus(allowed.includes(role) ? "allowed" : "denied");
    }

    checkRole().catch(() => setStatus("denied"));
  }, [allowed]);

  if (status === "checking") {
    return <div className="rounded-3xl bg-white p-6 text-sm font-bold text-slate-600 shadow-sm ring-1 ring-slate-100">Đang kiểm tra quyền...</div>;
  }

  if (status === "denied") {
    return (
      <section className="rounded-3xl border border-red-100 bg-white p-6 shadow-sm ring-1 ring-slate-100">
        <h2 className="text-2xl font-black text-slate-950">Không có quyền truy cập</h2>
        <p className="mt-2 text-slate-600">Tài khoản của anh/chị chỉ được xem báo cáo. Muốn nhập hoặc chỉnh sửa số liệu cần quyền Quản lý hoặc Quản trị.</p>
        <Link href="/dashboard" className="mt-5 inline-flex rounded-2xl bg-vnpt-600 px-5 py-3 text-sm font-black text-white hover:bg-vnpt-700">
          Về Tổng quan
        </Link>
      </section>
    );
  }

  return <>{children}</>;
}
