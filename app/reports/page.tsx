"use client";

import { useEffect, useMemo, useState } from "react";
import { BrandHeader } from "@/components/BrandHeader";
import { ExportCsvButton } from "@/components/ExportCsvButton";
import { LoadingBlock } from "@/components/LoadingBlock";
import { MonthFilter } from "@/components/MonthFilter";
import { PercentBadge } from "@/components/PercentBadge";
import { currentMonthKey, formatMonthLabel } from "@/lib/date";
import { actualAreaRows, employeeRows, formatConvertedValue, renewalAreaRows, renewalEmployeeRankRows, renewalTotals } from "@/lib/reportMath";
import { getAreaRenewals, getEmployees, getReports, getTargets, getRenewalEmployeeCollections } from "@/lib/storage";
import { AREAS, EMPLOYEE_AREAS, Area, EmployeeArea, AreaRenewal, DailyReport, Employee, MonthlyTarget, RenewalEmployeeCollection } from "@/lib/types";

export default function ReportsPage() {
  const [month, setMonth] = useState(currentMonthKey());
  const [area, setArea] = useState<EmployeeArea | "Tất cả">("Tất cả");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [targets, setTargets] = useState<MonthlyTarget[]>([]);
  const [areaRenewals, setAreaRenewals] = useState<AreaRenewal[]>([]);
  const [renewalCollections, setRenewalCollections] = useState<RenewalEmployeeCollection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [employeeData, reportData, targetData, renewalData, renewalCollectionData] = await Promise.all([
        getEmployees(),
        getReports(month),
        getTargets(month),
        getAreaRenewals(month),
        getRenewalEmployeeCollections(month),
      ]);
      setEmployees(employeeData.filter((employee) => employee.active));
      setReports(reportData);
      setTargets(targetData);
      setAreaRenewals(renewalData);
      setRenewalCollections(renewalCollectionData);
      setLoading(false);
    }
    load().catch((error) => {
      console.error(error);
      setLoading(false);
    });
  }, [month]);

  const filteredEmployees = area === "Tất cả" ? employees : employees.filter((employee) => employee.area === area);
  const filteredEmployeeIds = filteredEmployees.map((employee) => employee.id);
  const filteredReports = reports.filter((report) => filteredEmployeeIds.includes(report.employee_id));
  const filteredTargets = targets.filter((target) => filteredEmployeeIds.includes(target.employee_id));
  const employeeData = useMemo(() => employeeRows(filteredEmployees, filteredReports, filteredTargets), [filteredEmployees, filteredReports, filteredTargets]);
  const areaData = useMemo(() => actualAreaRows(employees, reports), [employees, reports]);
  const renewalAreaFilter: Area | "Tất cả" = AREAS.includes(area as Area) ? (area as Area) : "Tất cả";
  const renewalRows = useMemo(() => {
    const rows = renewalAreaRows(areaRenewals, renewalCollections);
    return renewalAreaFilter === "Tất cả" ? rows : rows.filter((row) => row.area === renewalAreaFilter);
  }, [areaRenewals, renewalCollections, renewalAreaFilter]);
  const renewalSummary = useMemo(() => renewalTotals(renewalRows), [renewalRows]);
  const renewalEmployeeRanks = useMemo(() => renewalEmployeeRankRows(renewalCollections, renewalAreaFilter), [renewalCollections, renewalAreaFilter]);

  const exportRows = employeeData.map((row, index) => ({
    STT: index + 1,
    "Nhân viên": row.employee.name,
    "Bộ phận": row.employee.department,
    "Khu vực/Nhóm": row.employee.area,
    Fiber: row.summary.fiber,
    MyTV: row.summary.mytv,
    Mesh: row.summary.mesh,
    Camera: row.summary.camera,
    "Quy đổi PTM": formatConvertedValue(row.summary.convertedDone),
    "Chỉ tiêu QĐ": formatConvertedValue(row.summary.convertedTarget),
    "% quy đổi": row.summary.convertedPercent,
  }));

  const renewalExportRows = renewalRows.map((row) => ({
    "Khu vực Quản lý": row.area,
    "Tổng Gia hạn": row.totalRenewal,
    "Đã Thu theo nhân viên": row.collected,
    "Còn tồn": row.remaining,
    "Tỉ lệ %": row.percent,
  }));

  return (
    <BrandHeader>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-vnpt-700">Báo cáo</p>
          <h2 className="mt-1 text-3xl font-black text-slate-950">Báo cáo {formatMonthLabel(month)}</h2>
          <p className="mt-2 text-slate-500">Chi tiết phát triển mới tách riêng với phần Gia Hạn. Gia Hạn được nhập và xem theo Khu vực Quản lý.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <MonthFilter value={month} onChange={setMonth} />
          <label className="flex flex-col gap-2 text-sm font-semibold text-slate-700">
            Khu vực/Nhóm nhân viên
            <select
              value={area}
              onChange={(event) => setArea(event.target.value as EmployeeArea | "Tất cả")}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none ring-vnpt-200 transition focus:border-vnpt-500 focus:ring-4"
            >
              <option>Tất cả</option>
              {EMPLOYEE_AREAS.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <ExportCsvButton filename={`chi-tiet-ptm-vnpt-quang-lap-${month}.csv`} rows={exportRows} />
        </div>
      </div>

      {loading ? <LoadingBlock /> : (
        <div className="space-y-6">
          <section className="overflow-hidden rounded-3xl border border-white bg-white shadow-sm ring-1 ring-slate-100">
            <div className="border-b border-slate-100 p-5">
              <h3 className="text-lg font-bold text-slate-950">Chi tiết phát triển mới theo nhân viên</h3>
              <p className="mt-1 text-sm text-slate-500">Đã bỏ Gia hạn khỏi bảng chi tiết này để tránh nhầm với báo cáo Gia Hạn riêng.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">#</th>
                    <th className="px-5 py-3">Nhân viên</th>
                    <th className="px-5 py-3">Bộ phận</th>
                    <th className="px-5 py-3">Khu vực/Nhóm</th>
                    <th className="px-5 py-3">Fiber</th>
                    <th className="px-5 py-3">MyTV</th>
                    <th className="px-5 py-3">Mesh</th>
                    <th className="px-5 py-3">Cam</th>
                    <th className="px-5 py-3">Quy đổi</th>
                    <th className="px-5 py-3">Chỉ tiêu QĐ</th>
                    <th className="px-5 py-3">% quy đổi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employeeData.map((row, index) => (
                    <tr key={row.employee.id}>
                      <td className="px-5 py-4 font-bold">{index + 1}</td>
                      <td className="px-5 py-4 font-bold text-slate-950">{row.employee.name}</td>
                      <td className="px-5 py-4">{row.employee.department}</td>
                      <td className="px-5 py-4">{row.employee.area}</td>
                      <td className="px-5 py-4">{row.summary.fiber}</td>
                      <td className="px-5 py-4">{row.summary.mytv}</td>
                      <td className="px-5 py-4">{row.summary.mesh}</td>
                      <td className="px-5 py-4">{row.summary.camera}</td>
                      <td className="px-5 py-4 font-bold text-vnpt-700">{formatConvertedValue(row.summary.convertedDone)}</td>
                      <td className="px-5 py-4 font-semibold text-slate-700">{formatConvertedValue(row.summary.convertedTarget)}</td>
                      <td className="px-5 py-4"><PercentBadge percent={row.summary.convertedPercent} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="overflow-hidden rounded-3xl border border-white bg-white shadow-sm ring-1 ring-slate-100">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-950">Gia Hạn theo từng Ô</h3>
                <p className="mt-1 text-sm text-slate-500">Tổng Gia hạn và Đã Thu lấy từ mục Gia hạn riêng, theo Khu vực Quản lý. Còn tồn = Tổng Gia hạn - Đã Thu.</p>
              </div>
              <ExportCsvButton filename={`gia-han-theo-o-${month}.csv`} rows={renewalExportRows} />
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-500">Tổng Gia hạn</p>
                <p className="mt-2 text-3xl font-black text-slate-950">{renewalSummary.totalRenewal}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-500">Đã Thu</p>
                <p className="mt-2 text-3xl font-black text-slate-950">{renewalSummary.collected}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-500">Còn tồn</p>
                <p className="mt-2 text-3xl font-black text-slate-950">{renewalSummary.remaining}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-500">Tỉ lệ thu</p>
                <p className="mt-2 text-3xl font-black text-slate-950">{renewalSummary.percent}%</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Khu vực Quản lý</th>
                    <th className="px-5 py-3">Tổng Gia hạn</th>
                    <th className="px-5 py-3">Đã Thu</th>
                    <th className="px-5 py-3">Còn tồn</th>
                    <th className="px-5 py-3">Tỉ lệ %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {renewalRows.map((row) => (
                    <tr key={row.area}>
                      <td className="px-5 py-4 font-bold text-slate-950">{row.area}</td>
                      <td className="px-5 py-4">{row.totalRenewal}</td>
                      <td className="px-5 py-4">{row.collected}</td>
                      <td className="px-5 py-4 font-bold text-rose-700">{row.remaining}</td>
                      <td className="px-5 py-4"><PercentBadge percent={row.percent} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="overflow-hidden rounded-3xl border border-white bg-white shadow-sm ring-1 ring-slate-100">
            <div className="border-b border-slate-100 p-5">
              <h3 className="text-lg font-bold text-slate-950">Xếp hạng phiếu thu Gia hạn theo nhân viên</h3>
              <p className="mt-1 text-sm text-slate-500">Bao gồm nhân viên trong khu vực và nhân viên ngoài địa bàn có thu phiếu Gia hạn.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">#</th>
                    <th className="px-5 py-3">Khu vực</th>
                    <th className="px-5 py-3">Nhân viên Gia hạn</th>
                    <th className="px-5 py-3">Nhóm nhân viên</th>
                    <th className="px-5 py-3">Phiếu đã thu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {renewalEmployeeRanks.map((row, index) => (
                    <tr key={`${row.area}-${row.employeeName}`}>
                      <td className="px-5 py-4 font-bold">{index + 1}</td>
                      <td className="px-5 py-4 font-bold text-slate-950">{row.area}</td>
                      <td className="px-5 py-4 font-bold text-slate-950">{row.employeeName}</td>
                      <td className="px-5 py-4">{row.employeeArea}</td>
                      <td className="px-5 py-4 font-black text-vnpt-700">{row.collected}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="overflow-hidden rounded-3xl border border-white bg-white shadow-sm ring-1 ring-slate-100">
            <div className="border-b border-slate-100 p-5">
              <h3 className="text-lg font-bold text-slate-950">Phát triển mới theo địa bàn phát sinh</h3>
              <p className="mt-1 text-sm text-slate-500">Bảng này chỉ còn Fiber, MyTV, Mesh, Camera và Quy đổi. Gia Hạn đã tách riêng bên trên.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Địa bàn</th>
                    <th className="px-5 py-3">Fiber</th>
                    <th className="px-5 py-3">MyTV</th>
                    <th className="px-5 py-3">Mesh</th>
                    <th className="px-5 py-3">Cam</th>
                    <th className="px-5 py-3">Quy đổi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {areaData.map((row) => (
                    <tr key={row.area}>
                      <td className="px-5 py-4 font-bold text-slate-950">{row.area}</td>
                      <td className="px-5 py-4">{row.summary.fiber}</td>
                      <td className="px-5 py-4">{row.summary.mytv}</td>
                      <td className="px-5 py-4">{row.summary.mesh}</td>
                      <td className="px-5 py-4">{row.summary.camera}</td>
                      <td className="px-5 py-4 font-bold text-vnpt-700">{formatConvertedValue(row.summary.convertedDone)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </BrandHeader>
  );
}
