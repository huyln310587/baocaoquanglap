"use client";

import { ReactNode, useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export function AuthGuard({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<"checking" | "allowed">(
    isSupabaseConfigured ? "checking" : "allowed"
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setStatus("allowed");
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      if (data.session) {
        setStatus("allowed");
      } else {
        window.location.href = "/login";
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (!session) {
        window.location.href = "/login";
      } else {
        setStatus("allowed");
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <div className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-100">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-vnpt-600 text-sm font-black text-white">
            VNPT
          </div>
          <p className="font-bold text-slate-950">Đang kiểm tra đăng nhập...</p>
          <p className="mt-1 text-sm text-slate-500">Báo cáo số liệu VNPT Địa bàn Quảng Lập</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
