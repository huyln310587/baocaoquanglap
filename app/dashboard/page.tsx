"use client";

import { useEffect, useMemo, useState } from "react";
import { AreaChart } from "@/components/AreaChart";
import { BrandHeader } from "@/components/BrandHeader";
import { LoadingBlock } from "@/components/LoadingBlock";
import { MonthFilter } from "@/components/MonthFilter";
import { PercentBadge } from "@/components/PercentBadge";
import { SummaryCard } from "@/components/SummaryCard";
import { currentMonthKey, formatMonthLabel } from "@/lib/date";
import { actualAreaRows, employeeRows, formatConvertedValue, getReportActualArea, renewalAreaRows, renewalTotals, serviceCompletion, sumReports } from "@/lib/reportMath";
import { getAreaRenewals, getAreaServiceTarget, getEmployees, getReports, getTargets, getRenewalEmployeeCollections } from "@/lib/storage";
import { AreaRenewal, AreaServiceTarget, DailyReport, Employee, MonthlyTarget, RenewalEmployeeCollection } from "@/lib/types";

export default function DashboardPage() {
  const [month, setMonth] = useState(currentMonthKey());
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [targets, setTargets] = useState<MonthlyTarget[]>([]);
  const [areaRenewals, setAreaRenewals] = useState<AreaRenewal[]>([]);
  const [renewalCollections, setRenewalCollections] = useState<RenewalEmployeeCollection[]>([]);
  const [areaServiceTarget, setAreaServiceTarget] = useState<AreaServiceTarget | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [employeeData, reportData, targetData, renewalData, renewalCollectionData, areaServiceTargetData] = await Promise.all([
        getEmployees(),
        getReports(month),
        getTargets(month),
        getAreaRenewals(month),
        getRenewalEmployeeCollections(month),
        getAreaServiceTarget(month),
      ]);
      setEmployees(employeeData.filter((employee) => employee.active));
      setReports(reportData);
      setTargets(targetData);
      setAreaRenewals(renewalData);
      setRenewalCollections(renewalCollectionData);
      setAreaServiceTarget(areaServiceTargetData);
      setLoading(false);
    }
    load().catch((error) => {
      console.error(error);
      setLoading(false);
    });
  }, [month]);

  const managedAreaReports = useMemo(
    () => reports.filter((report) => getReportActualArea(report, employees) !== "Địa bàn khác"),
    [reports, employees]
  );
  const managedAreaSummary = useMemo(() => sumReports(managedAreaReports, []), [managedAreaReports]);
  const outsideAreaSummary = useMemo(
    () => sumReports(reports.filter((report) => getReportActualArea(report, employees) === "Địa bàn khác"), []),
    [reports, employees]
  );
  const areas = useMemo(() => actualAreaRows(employees, reports), [employees, reports]);
  const renewals = useMemo(() => renewalAreaRows(areaRenewals, renewalCollections), [areaRenewals, renewalCollections]);
  const renewalSummary = useMemo(() => renewalTotals(renewals), [renewals]);
  const serviceStats = useMemo(() => serviceCompletion(managedAreaSummary, areaServiceTarget), [managedAreaSummary, areaServiceTarget]);
  const employeesRank = useMemo(() => employeeRows(employees, reports, targets).slice(0, 5), [employees, reports, targets]);

  return (
    <BrandHeader>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-vnpt-700">Tổng quan</p>
          <h2 className="mt-1 text-3xl font-black text-slate-950">Số liệu {formatMonthLabel(month)}</h2>
          <p className="mt-2 text-slate-500">Theo dõi PTM trong 4 khu vực chính và PTM ở địa bàn khác. Phần Gia Hạn vẫn tách riêng theo Khu vực Quản lý.</p>
        </div>
        <MonthFilter value={month} onChange={setMonth} />
      </div>

      {loading ? (
        <LoadingBlock />
      ) : (
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard label="Fiber mới" value={managedAreaSummary.fiber} note="Chỉ tính 4 khu vực Quảng Lập" />
            <SummaryCard label="MyTV mới" value={managedAreaSummary.mytv} note="Chỉ tính 4 khu vực Quảng Lập" />
            <SummaryCard label="Mesh Wifi" value={managedAreaSummary.mesh} note="Chỉ tính 4 khu vực Quảng Lập" />
            <SummaryCard label="Camera" value={managedAreaSummary.camera} note="Chỉ tính 4 khu vực Quảng Lập" />
            <SummaryCard
              label="Dịch vụ được giao"
              value={formatConvertedValue(serviceStats.total)}
              note="Chỉ tiêu Fiber + MyTV + Mesh + Camera"
            />
            <SummaryCard
              label="Đã hoàn thành"
              value={`${serviceStats.percent}%`}
              note={`4 khu vực: ${formatConvertedValue(serviceStats.done)} / ${formatConvertedValue(serviceStats.total)}`}
            />
            <SummaryCard label="PTM địa bàn khác" value={formatConvertedValue(outsideAreaSummary.convertedDone)} note="Không tính vào chỉ tiêu 4 khu vực" />
            <SummaryCard label="Tổng Gia hạn" value={renewalSummary.totalRenewal} note="Tổng phiếu gia hạn" />
            <SummaryCard label="Đã Thu" value={renewalSummary.collected} note={`Còn tồn: ${renewalSummary.remaining} · Tỉ lệ: ${renewalSummary.percent}%`} />
          </section>

          <AreaChart rows={areas} />

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="overflow-hidden rounded-3xl border border-white bg-white shadow-sm ring-1 ring-slate-100">
              <div className="border-b border-slate-100 p-5">
                <h3 className="text-lg font-bold text-slate-950">Gia Hạn theo từng Ô</h3>
                <p className="mt-1 text-sm text-slate-500">Tổng Gia hạn và Đã Thu có tiền nhập riêng theo Khu vực Quản lý.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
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
                    {renewals.map((row) => (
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
            </div>

            <div className="overflow-hidden rounded-3xl border border-white bg-white shadow-sm ring-1 ring-slate-100">
              <div className="border-b border-slate-100 p-5">
                <h3 className="text-lg font-bold text-slate-950">Top nhân viên PTM</h3>
                <p className="mt-1 text-sm text-slate-500">Xếp hạng theo phát triển mới quy đổi, không tính Gia Hạn.</p>
              </div>
              <div className="divide-y divide-slate-100">
                {employeesRank.map((row, index) => (
                  <div key={row.employee.id} className="flex items-center justify-between gap-3 p-5">
                    <div>
                      <p className="font-bold text-slate-950">#{index + 1} {row.employee.name}</p>
                      <p className="text-sm text-slate-500">{row.employee.department} · {row.employee.area}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <PercentBadge percent={row.summary.convertedPercent} />
                      <span className="text-xs font-semibold text-slate-500">QD: {formatConvertedValue(row.summary.convertedDone)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </BrandHeader>
  );
}
