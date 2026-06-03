"use client";

import { useEffect, useMemo, useState } from "react";
import { BrandHeader } from "@/components/BrandHeader";
import { RoleGuard } from "@/components/RoleGuard";
import { MonthFilter } from "@/components/MonthFilter";
import { currentMonthKey } from "@/lib/date";
import { calculateDevelopmentTarget, equivalentFromDevelopmentTarget, formatConvertedValue, serviceTargetTotal } from "@/lib/reportMath";
import { emptyAreaServiceTarget, getAreaServiceTarget, getEmployees, getTargets, saveAreaServiceTarget, saveTarget } from "@/lib/storage";
import { AreaServiceTarget, Employee, MonthlyTarget } from "@/lib/types";

export default function TargetsPage() {
  const [month, setMonth] = useState(currentMonthKey());
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [targets, setTargets] = useState<MonthlyTarget[]>([]);
  const [areaServiceTarget, setAreaServiceTarget] = useState<AreaServiceTarget | null>(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const [employeeData, targetData, areaTargetData] = await Promise.all([
      getEmployees(),
      getTargets(month),
      getAreaServiceTarget(month),
    ]);
    setEmployees(employeeData.filter((employee) => employee.active));
    setTargets(targetData);
    setAreaServiceTarget(areaTargetData || emptyAreaServiceTarget(month));
  }

  useEffect(() => {
    setMessage("");
    load().catch((error) => {
      setMessage(error instanceof Error ? error.message : "Không tải được chỉ tiêu.");
    });
  }, [month]);

  const areaTotal = useMemo(() => serviceTargetTotal(areaServiceTarget), [areaServiceTarget]);

  function getTarget(employeeId: string): MonthlyTarget {
    return targets.find((target) => target.employee_id === employeeId && target.target_month === month) || {
      id: crypto.randomUUID(),
      employee_id: employeeId,
      target_month: month,
      development_target: 0,
      fiber_target: 0,
      mytv_target: 0,
      mesh_target: 0,
      camera_target: 0,
      renewal_target: 0,
      payment_target: 0,
    };
  }

  function updateAreaServiceTarget(key: keyof Pick<AreaServiceTarget, "fiber_target" | "mytv_target" | "mesh_target" | "camera_target">, value: number) {
    const current = areaServiceTarget || emptyAreaServiceTarget(month);
    setAreaServiceTarget({ ...current, target_month: month, [key]: value });
  }

  function updateLocalTarget(employeeId: string, key: keyof MonthlyTarget, value: number) {
    const current = getTarget(employeeId);
    const next = { ...current, [key]: value };

    // Khi nhập Tổng quy đổi, tự lưu các giá trị tương đương để dễ xem lại dữ liệu.
    // Báo cáo vẫn dùng development_target làm chỉ tiêu chính, không cộng 4 cột này lần nữa.
    if (key === "development_target") {
      const equivalent = equivalentFromDevelopmentTarget(value);
      next.fiber_target = equivalent.fiber;
      next.mytv_target = equivalent.mytv;
      next.mesh_target = equivalent.mesh;
      next.camera_target = equivalent.camera;
    }

    setTargets((items) => {
      const exists = items.some((item) => item.id === next.id);
      return exists ? items.map((item) => item.id === next.id ? next : item) : [...items, next];
    });
  }

  async function saveAll() {
    setSaving(true);
    setMessage("");
    try {
      if (areaServiceTarget) {
        await saveAreaServiceTarget({ ...areaServiceTarget, target_month: month });
      }
      for (const employee of employees) {
        await saveTarget(getTarget(employee.id));
      }
      setMessage("Đã lưu chỉ tiêu tháng.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không lưu được chỉ tiêu. Anh kiểm tra đã chạy SQL V12 chưa.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <BrandHeader>
      <RoleGuard allowed={["admin", "manager"]}>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-vnpt-700">Chỉ tiêu</p>
          <h2 className="mt-1 text-3xl font-black text-slate-950">Đặt chỉ tiêu tháng</h2>
          <p className="mt-2 text-slate-500">Nhập chỉ tiêu dịch vụ toàn Địa bàn Quảng Lập và chỉ tiêu quy đổi cho từng nhân viên.</p>
        </div>
        <MonthFilter value={month} onChange={setMonth} />
      </div>

      <section className="mb-6 overflow-hidden rounded-3xl border border-white bg-white shadow-sm ring-1 ring-slate-100">
        <div className="border-b border-slate-100 p-5">
          <p className="text-sm font-black uppercase tracking-[0.2em] text-vnpt-700">Chỉ tiêu Địa bàn Quảng Lập</p>
          <h3 className="mt-2 text-xl font-black text-slate-950">Dịch vụ được giao toàn địa bàn</h3>
          <p className="mt-2 text-sm font-semibold text-slate-600">
            Nhập chỉ tiêu chung của Địa bàn Quảng Lập theo 4 dịch vụ: Fiber, MyTV, Mesh và Camera. Tổng này dùng cho ô <b>Dịch vụ được giao</b> và <b>Đã hoàn thành</b> ở trang Tổng quan.
          </p>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block text-sm font-semibold text-slate-700">
            Fiber
            <input
              type="number"
              min="0"
              value={Number(areaServiceTarget?.fiber_target || 0)}
              onChange={(event) => updateAreaServiceTarget("fiber_target", Number(event.target.value))}
              className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-lg font-black outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            MyTV
            <input
              type="number"
              min="0"
              value={Number(areaServiceTarget?.mytv_target || 0)}
              onChange={(event) => updateAreaServiceTarget("mytv_target", Number(event.target.value))}
              className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-lg font-black outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Mesh
            <input
              type="number"
              min="0"
              value={Number(areaServiceTarget?.mesh_target || 0)}
              onChange={(event) => updateAreaServiceTarget("mesh_target", Number(event.target.value))}
              className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-lg font-black outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Camera
            <input
              type="number"
              min="0"
              value={Number(areaServiceTarget?.camera_target || 0)}
              onChange={(event) => updateAreaServiceTarget("camera_target", Number(event.target.value))}
              className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-lg font-black outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
            />
          </label>
          <div className="rounded-2xl border border-vnpt-100 bg-vnpt-50 p-4">
            <p className="text-sm font-semibold text-slate-500">Tổng dịch vụ được giao</p>
            <p className="mt-2 text-3xl font-black text-vnpt-700">{formatConvertedValue(areaTotal)}</p>
            <p className="mt-1 text-xs font-semibold text-slate-500">Fiber + MyTV + Mesh + Camera</p>
          </div>
        </div>
      </section>

      <section className="mb-6 rounded-3xl border border-vnpt-100 bg-vnpt-50 p-5 shadow-sm ring-1 ring-vnpt-100">
        <p className="text-sm font-black uppercase tracking-[0.2em] text-vnpt-700">Quy đổi phát triển mới theo nhân viên</p>
        <h3 className="mt-2 text-xl font-black text-slate-950">Tính ngược từ Tổng quy đổi</h3>
        <p className="mt-2 text-sm font-semibold text-slate-600">
          Quy ước: <span className="font-black text-slate-950">1 Fiber = 2 MyTV = 3 Mesh = 3 Camera</span>.
          Khi nhập <span className="font-black text-vnpt-700">Tổng quy đổi</span>, web sẽ hiển thị số lượng tương đương cho từng dịch vụ.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Ví dụ Tổng quy đổi 10 = 10 Fiber = 20 MyTV = 30 Mesh = 30 Camera. Gia hạn được nhập riêng theo Khu vực Quản lý ở mục Gia hạn.
        </p>
      </section>

      <section className="overflow-hidden rounded-3xl border border-white bg-white shadow-sm ring-1 ring-slate-100">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-lg font-bold text-slate-950">Bảng chỉ tiêu nhân viên</h3>
          <button disabled={saving} onClick={saveAll} className="rounded-2xl bg-vnpt-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-vnpt-700 disabled:bg-slate-300">
            {saving ? "Đang lưu..." : "Lưu chỉ tiêu"}
          </button>
        </div>
        {message ? <p className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-vnpt-700">{message}</p> : null}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Nhân viên</th>
                <th className="px-5 py-3">Địa bàn</th>
                <th className="px-5 py-3">Tổng quy đổi</th>
                <th className="px-5 py-3">= Fiber</th>
                <th className="px-5 py-3">= MyTV</th>
                <th className="px-5 py-3">= Mesh</th>
                <th className="px-5 py-3">= Camera</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map((employee) => {
                const target = getTarget(employee.id);
                const developmentTarget = calculateDevelopmentTarget(target);
                const equivalent = equivalentFromDevelopmentTarget(developmentTarget);
                return (
                  <tr key={employee.id}>
                    <td className="px-5 py-4 font-bold text-slate-950">{employee.name}</td>
                    <td className="px-5 py-4">{employee.area}</td>
                    <td className="px-5 py-4">
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={Number(target.development_target || developmentTarget || 0)}
                        onChange={(event) => updateLocalTarget(employee.id, "development_target", Number(event.target.value))}
                        className="w-28 rounded-xl border border-vnpt-200 bg-vnpt-50 px-3 py-2 font-black text-vnpt-700 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                      />
                    </td>
                    <td className="px-5 py-4 font-bold text-slate-700">{formatConvertedValue(equivalent.fiber)}</td>
                    <td className="px-5 py-4 font-bold text-slate-700">{formatConvertedValue(equivalent.mytv)}</td>
                    <td className="px-5 py-4 font-bold text-slate-700">{formatConvertedValue(equivalent.mesh)}</td>
                    <td className="px-5 py-4 font-bold text-slate-700">{formatConvertedValue(equivalent.camera)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
          </RoleGuard>
    </BrandHeader>
  );
}
