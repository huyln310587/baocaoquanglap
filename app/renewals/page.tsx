"use client";

import { useEffect, useMemo, useState } from "react";
import { BrandHeader } from "@/components/BrandHeader";
import { RoleGuard } from "@/components/RoleGuard";
import { ExportCsvButton } from "@/components/ExportCsvButton";
import { LoadingBlock } from "@/components/LoadingBlock";
import { MonthFilter } from "@/components/MonthFilter";
import { PercentBadge } from "@/components/PercentBadge";
import { SummaryCard } from "@/components/SummaryCard";
import { currentMonthKey, formatMonthLabel } from "@/lib/date";
import { renewalAreaRows, renewalEmployeeRankRows, renewalTotals } from "@/lib/reportMath";
import {
  deleteRenewalEmployeeCollection,
  getAreaRenewals,
  getEmployees,
  getRenewalEmployeeCollections,
  saveAreaRenewal,
  saveRenewalEmployeeCollection,
} from "@/lib/storage";
import { AREAS, Area, AreaRenewal, Employee, RenewalEmployeeCollection } from "@/lib/types";

const OUTSIDE_EMPLOYEE = "__outside_employee__";

type RenewalTargetForm = {
  id: string | null;
  total_renewal: number;
  collected: number;
  note: string;
};

type EmployeeCollectionForm = {
  id: string | null;
  area: Area;
  employee_id: string;
  outside_name: string;
  collected: number;
  note: string;
};

export default function RenewalsPage() {
  const [month, setMonth] = useState(currentMonthKey());
  const [area, setArea] = useState<Area>("Ka Đơn");
  const [rankArea, setRankArea] = useState<Area | "Tất cả">("Tất cả");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [rowsRaw, setRowsRaw] = useState<AreaRenewal[]>([]);
  const [employeeCollections, setEmployeeCollections] = useState<RenewalEmployeeCollection[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingTarget, setSavingTarget] = useState(false);
  const [savingEmployee, setSavingEmployee] = useState(false);
  const [message, setMessage] = useState("");
  const [targetForm, setTargetForm] = useState<RenewalTargetForm>({ id: null, total_renewal: 0, collected: 0, note: "" });
  const [employeeForm, setEmployeeForm] = useState<EmployeeCollectionForm>({
    id: null,
    area: "Ka Đơn",
    employee_id: "",
    outside_name: "",
    collected: 0,
    note: "",
  });

  async function load() {
    setLoading(true);
    const [employeeData, renewalData, collectionData] = await Promise.all([
      getEmployees(),
      getAreaRenewals(month),
      getRenewalEmployeeCollections(month),
    ]);
    setEmployees(employeeData.filter((employee) => employee.active));
    setRowsRaw(renewalData);
    setEmployeeCollections(collectionData);
    setLoading(false);
  }

  useEffect(() => {
    load().catch((error) => {
      setMessage(error instanceof Error ? error.message : "Không tải được số liệu Gia hạn.");
      setLoading(false);
    });
  }, [month]);

  useEffect(() => {
    const existing = rowsRaw.find((row) => row.target_month === month && row.area === area);
    if (existing) {
      setTargetForm({
        id: existing.id,
        total_renewal: Number(existing.total_renewal || 0),
        collected: Number(existing.collected || 0),
        note: existing.note || "",
      });
    } else {
      setTargetForm({ id: null, total_renewal: 0, collected: 0, note: "" });
    }
  }, [rowsRaw, month, area]);

  useEffect(() => {
    setEmployeeForm((current) => ({ ...current, area }));
  }, [area]);

  useEffect(() => {
    const selectedEmployee = employees.find((employee) => employee.id === employeeForm.employee_id);
    if (!selectedEmployee) return;
    const existing = employeeCollections.find(
      (row) => row.target_month === month && row.area === employeeForm.area && row.employee_id === selectedEmployee.id
    );
    if (existing) {
      setEmployeeForm((current) => ({
        ...current,
        id: existing.id,
        collected: Number(existing.collected || 0),
        note: existing.note || "",
      }));
    } else {
      setEmployeeForm((current) => ({ ...current, id: null, collected: 0, note: "" }));
    }
  }, [employeeForm.employee_id, employeeForm.area, month, employees, employeeCollections]);

  const rows = useMemo(() => renewalAreaRows(rowsRaw, employeeCollections), [rowsRaw, employeeCollections]);
  const totals = useMemo(() => renewalTotals(rows), [rows]);
  const selectedAreaRow = rows.find((row) => row.area === area);
  const remaining = Math.max(Number(targetForm.total_renewal || 0) - Number(targetForm.collected || 0), 0);
  const percent = Number(targetForm.total_renewal || 0) > 0 ? Math.round((Number(targetForm.collected || 0) / Number(targetForm.total_renewal || 0)) * 100) : 0;
  const selectedEmployeeCollected = selectedAreaRow?.employeeCollected || 0;
  const rankRows = useMemo(() => renewalEmployeeRankRows(employeeCollections, rankArea), [employeeCollections, rankArea]);

  const exportAreaRows = rows.map((row) => ({
    "Khu vực Quản lý": row.area,
    "Tổng Gia hạn": row.totalRenewal,
    "Đã Thu có tiền": row.collected,
    "Phiếu nhân viên Gia hạn": row.employeeCollected,
    "Còn tồn": row.remaining,
    "Tỉ lệ %": row.percent,
  }));

  const exportRankRows = rankRows.map((row, index) => ({
    STT: index + 1,
    "Khu vực Quản lý": row.area,
    "Nhân viên Gia hạn": row.employeeName,
    "Nhóm nhân viên": row.employeeArea,
    "Phiếu Gia hạn": row.collected,
    "Ghi chú": row.note,
  }));

  async function handleTargetSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingTarget(true);
    setMessage("");
    const isUpdate = Boolean(targetForm.id);
    const next: AreaRenewal = {
      id: targetForm.id || crypto.randomUUID(),
      target_month: month,
      area,
      total_renewal: Number(targetForm.total_renewal || 0),
      collected: Number(targetForm.collected || 0),
      note: targetForm.note,
    };
    try {
      await saveAreaRenewal(next);
      setMessage(isUpdate ? "Đã cập nhật Tổng Gia hạn cho Khu vực Quản lý." : "Đã lưu Tổng Gia hạn cho Khu vực Quản lý.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không lưu được Tổng Gia hạn.");
    } finally {
      setSavingTarget(false);
    }
  }

  async function handleEmployeeSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingEmployee(true);
    setMessage("");

    const selectedEmployee = employees.find((employee) => employee.id === employeeForm.employee_id);
    const isOutside = employeeForm.employee_id === OUTSIDE_EMPLOYEE;
    const employeeName = isOutside ? employeeForm.outside_name.trim() : selectedEmployee?.name || "";
    const employeeArea = isOutside ? "Ngoài địa bàn" : selectedEmployee?.area || "Khác";

    if (!employeeName) {
      setMessage("Anh cần chọn nhân viên gia hạn hoặc nhập tên nhân viên ngoài địa bàn.");
      setSavingEmployee(false);
      return;
    }

    const existing = employeeCollections.find((row) => {
      if (employeeForm.id && row.id === employeeForm.id) return true;
      if (isOutside) {
        return row.target_month === month && row.area === employeeForm.area && !row.employee_id && row.employee_name.toLowerCase() === employeeName.toLowerCase();
      }
      return row.target_month === month && row.area === employeeForm.area && row.employee_id === selectedEmployee?.id;
    });

    const next: RenewalEmployeeCollection = {
      id: employeeForm.id || existing?.id || crypto.randomUUID(),
      target_month: month,
      area: employeeForm.area,
      employee_id: isOutside ? null : selectedEmployee?.id || null,
      employee_name: employeeName,
      employee_area: employeeArea as RenewalEmployeeCollection["employee_area"],
      collected: Number(employeeForm.collected || 0),
      note: employeeForm.note,
    };

    try {
      await saveRenewalEmployeeCollection(next);
      setMessage(existing || employeeForm.id ? "Đã cập nhật phiếu Gia hạn cho nhân viên." : "Đã lưu phiếu Gia hạn cho nhân viên.");
      await load();
      setEmployeeForm((current) => ({ ...current, id: next.id }));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không lưu được phiếu thu Gia hạn theo nhân viên.");
    } finally {
      setSavingEmployee(false);
    }
  }

  async function handleDeleteCollection(row: RenewalEmployeeCollection) {
    if (!window.confirm(`Xóa phiếu thu Gia hạn của ${row.employee_name} tại ${row.area}?`)) return;
    setMessage("");
    try {
      await deleteRenewalEmployeeCollection(row.id);
      setMessage("Đã xóa phiếu Gia hạn theo nhân viên.");
      await load();
      if (employeeForm.id === row.id) {
        setEmployeeForm({ id: null, area: row.area, employee_id: "", outside_name: "", collected: 0, note: "" });
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không xóa được phiếu thu Gia hạn.");
    }
  }

  function editCollection(row: RenewalEmployeeCollection) {
    setArea(row.area);
    setEmployeeForm({
      id: row.id,
      area: row.area,
      employee_id: row.employee_id || OUTSIDE_EMPLOYEE,
      outside_name: row.employee_id ? "" : row.employee_name,
      collected: Number(row.collected || 0),
      note: row.note || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <BrandHeader>
      <RoleGuard allowed={["admin", "manager"]}>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-vnpt-700">Gia Hạn</p>
          <h2 className="mt-1 text-3xl font-black text-slate-950">Nhập & báo cáo Gia Hạn {formatMonthLabel(month)}</h2>
          <p className="mt-2 text-slate-500">Tổng Gia hạn và Đã Thu có tiền được nhập riêng theo Khu vực Quản lý. Phiếu Gia hạn theo nhân viên chỉ dùng để xếp hạng, không cộng vào tỷ lệ khu vực.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <MonthFilter value={month} onChange={setMonth} />
          <ExportCsvButton filename={`gia-han-theo-khu-vuc-${month}.csv`} rows={exportAreaRows} />
        </div>
      </div>

      {loading ? <LoadingBlock /> : (
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard label="Tổng Gia hạn" value={totals.totalRenewal} note="Tổng phiếu của tất cả Ô" />
            <SummaryCard label="Đã Thu có tiền" value={totals.collected} note="Nhập riêng theo Khu vực Quản lý" />
            <SummaryCard label="Còn tồn" value={totals.remaining} note="Tổng Gia hạn - Đã Thu" />
            <SummaryCard label="Tỉ lệ thu" value={`${totals.percent}%`} note="Đã Thu có tiền / Tổng Gia hạn" />
          </section>

          <div className="grid gap-6 xl:grid-cols-2">
            <form onSubmit={handleTargetSubmit} className="rounded-3xl border border-white bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
              <div className="mb-5 rounded-2xl border border-vnpt-100 bg-vnpt-50 p-4 text-sm text-vnpt-900">
                <b>{targetForm.id ? "Đang sửa Gia hạn của khu vực." : "Chưa có Gia hạn cho khu vực này."}</b> Tổng Gia hạn và Đã Thu có tiền thuộc về Khu vực Quản lý, không lấy từ bảng xếp hạng nhân viên.
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-slate-700">
                  Khu vực Quản lý
                  <select
                    value={area}
                    onChange={(event) => setArea(event.target.value as Area)}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                  >
                    {AREAS.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Tổng Gia hạn
                  <input
                    type="number"
                    min="0"
                    value={targetForm.total_renewal}
                    onChange={(event) => setTargetForm({ ...targetForm, total_renewal: Number(event.target.value) })}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-lg font-bold outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                  />
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Đã Thu có tiền
                  <input
                    type="number"
                    min="0"
                    value={targetForm.collected}
                    onChange={(event) => setTargetForm({ ...targetForm, collected: Number(event.target.value) })}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-lg font-bold outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                  />
                </label>
                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:col-span-2">
                  <p className="text-sm font-semibold text-slate-500">Tự tính theo nhân viên đã thu</p>
                  <p className="mt-2 text-sm text-slate-700">Đã Thu có tiền: <b className="text-vnpt-700">{Number(targetForm.collected || 0)}</b></p>
                  <p className="mt-1 text-sm text-slate-700">Còn tồn: <b className="text-rose-700">{remaining}</b></p>
                  <p className="mt-1 text-sm text-slate-700">Tỉ lệ thu theo tiền: <b className="text-vnpt-700">{percent}%</b></p>
                <p className="mt-1 text-sm text-slate-700">Phiếu nhân viên Gia hạn: <b className="text-slate-700">{selectedEmployeeCollected}</b> <span className="text-xs text-slate-500">(chỉ dùng xếp hạng, không trừ tồn)</span></p>
                </div>
              </div>
              <label className="mt-5 block text-sm font-semibold text-slate-700">
                Ghi chú Gia hạn khu vực
                <textarea
                  value={targetForm.note}
                  onChange={(event) => setTargetForm({ ...targetForm, note: event.target.value })}
                  rows={3}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                  placeholder="Ví dụ: số tồn chuyển tháng, giao bổ sung..."
                />
              </label>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button disabled={savingTarget} className="rounded-2xl bg-vnpt-600 px-5 py-3 font-bold text-white shadow-sm transition hover:bg-vnpt-700 disabled:bg-slate-300">
                  {savingTarget ? "Đang lưu..." : targetForm.id ? "Cập nhật Tổng Gia hạn" : "Lưu Tổng Gia hạn"}
                </button>
              </div>
            </form>

            <form onSubmit={handleEmployeeSubmit} className="rounded-3xl border border-white bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
              <div className="mb-5 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-900">
                <b>Nhập phiếu Gia hạn theo nhân viên để xếp hạng.</b> Số này không cộng vào Đã Thu có tiền và không dùng để tính Còn tồn khu vực.
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-slate-700">
                  Khu vực Quản lý của phiếu thu
                  <select
                    value={employeeForm.area}
                    onChange={(event) => setEmployeeForm({ ...employeeForm, area: event.target.value as Area })}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                  >
                    {AREAS.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Nhân viên Gia hạn
                  <select
                    value={employeeForm.employee_id}
                    onChange={(event) => setEmployeeForm({ ...employeeForm, employee_id: event.target.value, outside_name: "" })}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                  >
                    <option value="">Chọn nhân viên</option>
                    {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · {employee.area}</option>)}
                    <option value={OUTSIDE_EMPLOYEE}>Nhân viên ngoài địa bàn</option>
                  </select>
                </label>
                {employeeForm.employee_id === OUTSIDE_EMPLOYEE ? (
                  <label className="block text-sm font-semibold text-slate-700">
                    Tên nhân viên ngoài địa bàn
                    <input
                      value={employeeForm.outside_name}
                      onChange={(event) => setEmployeeForm({ ...employeeForm, outside_name: event.target.value })}
                      className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                      placeholder="Nhập tên nhân viên ngoài địa bàn"
                    />
                  </label>
                ) : null}
                <label className="block text-sm font-semibold text-slate-700">
                  Phiếu Gia hạn của nhân viên
                  <input
                    type="number"
                    min="0"
                    value={employeeForm.collected}
                    onChange={(event) => setEmployeeForm({ ...employeeForm, collected: Number(event.target.value) })}
                    className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-lg font-bold outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                  />
                </label>
              </div>
              <label className="mt-5 block text-sm font-semibold text-slate-700">
                Ghi chú phiếu thu
                <textarea
                  value={employeeForm.note}
                  onChange={(event) => setEmployeeForm({ ...employeeForm, note: event.target.value })}
                  rows={3}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                  placeholder="Ví dụ: phiếu có tiền / phiếu không có tiền / thu hộ khu vực..."
                />
              </label>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button disabled={savingEmployee} className="rounded-2xl bg-emerald-600 px-5 py-3 font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:bg-slate-300">
                  {savingEmployee ? "Đang lưu..." : employeeForm.id ? "Cập nhật phiếu thu" : "Lưu phiếu thu"}
                </button>
                <button
                  type="button"
                  onClick={() => setEmployeeForm({ id: null, area, employee_id: "", outside_name: "", collected: 0, note: "" })}
                  className="rounded-2xl border border-slate-200 bg-white px-5 py-3 font-bold text-slate-700 shadow-sm transition hover:border-vnpt-200 hover:text-vnpt-700"
                >
                  Nhập dòng mới
                </button>
                {message ? <p className="text-sm font-semibold text-vnpt-700">{message}</p> : null}
              </div>
            </form>
          </div>

          <section className="overflow-hidden rounded-3xl border border-white bg-white shadow-sm ring-1 ring-slate-100">
            <div className="border-b border-slate-100 p-5">
              <h3 className="text-lg font-bold text-slate-950">Chi tiết Gia Hạn theo Khu vực Quản lý</h3>
              <p className="mt-1 text-sm text-slate-500">Đã Thu có tiền nhập riêng theo Khu vực Quản lý. Phiếu Gia hạn theo nhân viên chỉ để xếp hạng, không cộng vào tỷ lệ khu vực.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Khu vực Quản lý</th>
                    <th className="px-5 py-3">Tổng Gia hạn</th>
                    <th className="px-5 py-3">Đã Thu có tiền</th>
                    <th className="px-5 py-3">Phiếu NV Gia hạn</th>
                    <th className="px-5 py-3">Còn tồn</th>
                    <th className="px-5 py-3">Tỉ lệ %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => (
                    <tr key={row.area}>
                      <td className="px-5 py-4 font-bold text-slate-950">{row.area}</td>
                      <td className="px-5 py-4">{row.totalRenewal}</td>
                      <td className="px-5 py-4 font-bold text-vnpt-700">{row.collected}</td>
                      <td className="px-5 py-4 font-bold text-slate-700">{row.employeeCollected}</td>
                      <td className="px-5 py-4 font-bold text-rose-700">{row.remaining}</td>
                      <td className="px-5 py-4"><PercentBadge percent={row.percent} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="overflow-hidden rounded-3xl border border-white bg-white shadow-sm ring-1 ring-slate-100">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-950">Bảng xếp hạng phiếu Gia hạn theo nhân viên</h3>
                <p className="mt-1 text-sm text-slate-500">Xếp hạng từng nhân viên trong từng Khu vực Quản lý. Số này tách riêng, không cộng vào Đã Thu có tiền của khu vực.</p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <label className="text-sm font-semibold text-slate-700">
                  Lọc Khu vực
                  <select
                    value={rankArea}
                    onChange={(event) => setRankArea(event.target.value as Area | "Tất cả")}
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                  >
                    <option>Tất cả</option>
                    {AREAS.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <ExportCsvButton filename={`xep-hang-phieu-thu-gia-han-${month}.csv`} rows={exportRankRows} />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">#</th>
                    <th className="px-5 py-3">Khu vực</th>
                    <th className="px-5 py-3">Nhân viên Gia hạn</th>
                    <th className="px-5 py-3">Nhóm nhân viên</th>
                    <th className="px-5 py-3">Phiếu Gia hạn</th>
                    <th className="px-5 py-3">Ghi chú</th>
                    <th className="px-5 py-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rankRows.length === 0 ? (
                    <tr><td colSpan={7} className="px-5 py-8 text-center text-slate-500">Chưa có phiếu thu Gia hạn theo nhân viên.</td></tr>
                  ) : rankRows.map((row, index) => {
                    const source = employeeCollections.find((item) => item.area === row.area && item.employee_name === row.employeeName);
                    return (
                      <tr key={`${row.area}-${row.employeeName}`}>
                        <td className="px-5 py-4 font-bold">{index + 1}</td>
                        <td className="px-5 py-4 font-bold text-slate-950">{row.area}</td>
                        <td className="px-5 py-4 font-bold text-slate-950">{row.employeeName}</td>
                        <td className="px-5 py-4">{row.employeeArea}</td>
                        <td className="px-5 py-4 font-black text-vnpt-700">{row.collected}</td>
                        <td className="px-5 py-4 text-slate-500">{row.note}</td>
                        <td className="px-5 py-4">
                          {source ? (
                            <div className="flex gap-2">
                              <button type="button" onClick={() => editCollection(source)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:border-vnpt-200 hover:text-vnpt-700">Sửa</button>
                              <button type="button" onClick={() => handleDeleteCollection(source)} className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50">Xóa</button>
                            </div>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
          </RoleGuard>
    </BrandHeader>
  );
}
