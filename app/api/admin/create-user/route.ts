import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { EMPLOYEE_AREAS, DEPARTMENTS, USER_ROLES } from "@/lib/types";

export const runtime = "nodejs";

type CreateUserPayload = {
  email?: string;
  password?: string;
  full_name?: string;
  role?: string;
  department?: string | null;
  area?: string | null;
};

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonError("Thiếu SUPABASE_SERVICE_ROLE_KEY trên server/Vercel. Không thể tạo tài khoản bằng quyền Admin.", 500);
  }

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return jsonError("Chưa có phiên đăng nhập Admin.", 401);

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(token);
  if (authError || !authData.user) return jsonError("Phiên đăng nhập không hợp lệ.", 401);

  const { data: adminProfile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError) return jsonError(profileError.message, 500);
  if (adminProfile?.role !== "admin") return jsonError("Chỉ tài khoản Admin mới được tạo tài khoản đăng nhập.", 403);

  const payload = (await request.json()) as CreateUserPayload;
  const email = String(payload.email || "").trim().toLowerCase();
  const password = String(payload.password || "");
  const fullName = String(payload.full_name || email).trim();
  const role = USER_ROLES.includes(payload.role as any) ? payload.role : "staff";
  const department = DEPARTMENTS.includes(payload.department as any) ? payload.department : null;
  const area = EMPLOYEE_AREAS.includes(payload.area as any) ? payload.area : null;

  if (!email) return jsonError("Vui lòng nhập email.");
  if (password.length < 6) return jsonError("Mật khẩu tối thiểu 6 ký tự.");

  const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      name: fullName,
      role,
    },
  });

  if (createError || !created.user) {
    return jsonError(createError?.message || "Không tạo được tài khoản.", 400);
  }

  const { error: upsertError } = await supabaseAdmin.from("profiles").upsert({
    id: created.user.id,
    email,
    full_name: fullName,
    role,
    department,
    area,
  });

  if (upsertError) return jsonError(upsertError.message, 500);

  return NextResponse.json({
    ok: true,
    user: {
      id: created.user.id,
      email,
      full_name: fullName,
      role,
      department,
      area,
    },
  });
}
