import { AREAS, REPORT_AREAS, ReportArea, AreaRenewal, AreaServiceTarget, DailyReport, Employee, MonthlyTarget, ReportSummary, RenewalEmployeeCollection, isReportArea, defaultReportAreaForEmployeeArea } from "./types";

// Quy đổi phát triển mới theo yêu cầu:
// Tổng quy đổi được đặt theo đơn vị Fiber tương đương.
// Tính ngược từ tổng quy đổi:
// 1 Fiber = 2 MyTV = 3 Mesh = 3 Camera.
// Nghĩa là nếu chỉ tiêu quy đổi là 10 thì tương đương:
// 10 Fiber hoặc 20 MyTV hoặc 30 Mesh hoặc 30 Camera.
export function calculateConvertedDevelopment(values: {
  fiber?: number;
  mytv?: number;
  mesh?: number;
  camera?: number;
}) {
  return (
    Number(values.fiber || 0) +
    Number(values.mytv || 0) / 2 +
    Number(values.mesh || 0) / 3 +
    Number(values.camera || 0) / 3
  );
}

export function calculateDevelopmentTarget(target: MonthlyTarget) {
  const directTarget = Number(target.development_target || 0);
  if (directTarget > 0) return directTarget;

  // Dữ liệu cũ của bản V3 vẫn được hỗ trợ: nếu chưa có cột development_target
  // thì web tạm tính từ 4 cột chỉ tiêu cũ.
  return calculateConvertedDevelopment({
    fiber: target.fiber_target,
    mytv: target.mytv_target,
    mesh: target.mesh_target,
    camera: target.camera_target,
  });
}

export function equivalentFromDevelopmentTarget(total: number) {
  const value = Number(total || 0);
  return {
    fiber: value,
    mytv: value * 2,
    mesh: value * 3,
    camera: value * 3,
  };
}

export function formatConvertedValue(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

export function sumReports(reports: DailyReport[], targets: MonthlyTarget[] = []): ReportSummary {
  const summary = reports.reduce(
    (acc, report) => {
      acc.fiber += Number(report.fiber || 0);
      acc.mytv += Number(report.mytv || 0);
      acc.mesh += Number(report.mesh || 0);
      acc.camera += Number(report.camera || 0);
      acc.renewal += Number(report.renewal || 0);
      acc.payment += Number(report.payment || 0);
      return acc;
    },
    { fiber: 0, mytv: 0, mesh: 0, camera: 0, renewal: 0, payment: 0 }
  );

  const convertedTarget = targets.reduce((acc, target) => acc + calculateDevelopmentTarget(target), 0);
  const convertedDone = calculateConvertedDevelopment(summary);
  // Từ bản V10, Gia hạn được nhập riêng theo Khu vực Quản lý nên tỷ lệ tổng ở đây chỉ tính PTM quy đổi.
  const totalDone = convertedDone;
  const targetTotal = convertedTarget;
  const percent = targetTotal > 0 ? Math.round((totalDone / targetTotal) * 100) : 0;
  const convertedPercent = convertedTarget > 0 ? Math.round((convertedDone / convertedTarget) * 100) : 0;

  return { ...summary, totalDone, totalTarget: targetTotal, percent, convertedDone, convertedTarget, convertedPercent };
}

function normalizeEmployeeName(value: string) {
  return String(value || "").trim().toLowerCase();
}

function targetConvertedTotal(targets: MonthlyTarget[]) {
  return targets.reduce((acc, target) => acc + calculateDevelopmentTarget(target), 0);
}

export function employeeRows(employees: Employee[], reports: DailyReport[], targets: MonthlyTarget[]) {
  return employees.map((employee) => {
    const ownReports = reports.filter((report) => report.employee_id === employee.id);
    const ownTargets = targets.filter((target) => target.employee_id === employee.id);

    // Trường hợp đổi nhân viên sang nhóm ghép như "Quảng Lập/Proh":
    // nếu chỉ tiêu cũ đang nằm ở bản ghi nhân viên trùng tên khác, web sẽ tự lấy chỉ tiêu đó để không bị hiện 0%.
    const sameNameEmployeeIds = employees
      .filter((item) => item.id !== employee.id && normalizeEmployeeName(item.name) === normalizeEmployeeName(employee.name))
      .map((item) => item.id);
    const sameNameTargets = targets.filter((target) => sameNameEmployeeIds.includes(target.employee_id));
    const effectiveTargets = targetConvertedTotal(ownTargets) > 0 ? ownTargets : sameNameTargets;

    const summary = sumReports(ownReports, effectiveTargets);
    return { employee, summary };
  }).sort((a, b) => b.summary.convertedPercent - a.summary.convertedPercent || b.summary.convertedDone - a.summary.convertedDone);
}

export function getReportActualArea(report: DailyReport, employees: Employee[]): ReportArea {
  if (isReportArea(report.report_area)) return report.report_area;
  const employee = employees.find((item) => item.id === report.employee_id);
  const employeeArea = employee?.area;
  return defaultReportAreaForEmployeeArea(employeeArea, "Quảng Lập");
}

export function isOutsideManagedAreaReport(report: DailyReport, employees: Employee[]) {
  return getReportActualArea(report, employees) === "Địa bàn khác";
}

// Báo cáo địa bàn phát triển mới: vẫn giữ theo địa bàn phát sinh thực tế nếu có dữ liệu report_area.
// Phần này không dùng để tính tỷ lệ gia hạn.
export function actualAreaRows(employees: Employee[], reports: DailyReport[]) {
  return REPORT_AREAS.map((area) => {
    const areaReports = reports.filter((report) => getReportActualArea(report, employees) === area);
    return { area, summary: sumReports(areaReports, []) };
  }).sort((a, b) => b.summary.convertedDone - a.summary.convertedDone || b.summary.totalDone - a.summary.totalDone);
}

// Báo cáo Gia Hạn riêng theo từng Ô quản lý.
// total_renewal = Tổng Gia hạn của Khu vực Quản lý.
// collected = Đã Thu có tiền của Khu vực Quản lý, nhập riêng tại form Tổng Gia hạn.
// employeeCollected = Phiếu Gia hạn theo nhân viên, chỉ dùng để xếp hạng cá nhân, KHÔNG cộng vào Đã Thu khu vực.
export function renewalAreaRows(areaRenewals: AreaRenewal[], employeeCollections: RenewalEmployeeCollection[] = []) {
  return AREAS.map((area) => {
    const rows = areaRenewals.filter((row) => row.area === area);
    const collectionRows = employeeCollections.filter((row) => row.area === area);
    const totalRenewal = rows.reduce((acc, row) => acc + Number(row.total_renewal || 0), 0);
    const collected = rows.reduce((acc, row) => acc + Number(row.collected || 0), 0);
    const employeeCollected = collectionRows.reduce((acc, row) => acc + Number(row.collected || 0), 0);
    const remaining = Math.max(totalRenewal - collected, 0);
    const percent = totalRenewal > 0 ? Math.round((collected / totalRenewal) * 100) : 0;
    return { area, totalRenewal, collected, employeeCollected, remaining, percent };
  });
}

export function renewalEmployeeRankRows(collections: RenewalEmployeeCollection[], areaFilter?: ReportArea | "Tất cả") {
  const map = new Map<string, { area: string; employeeName: string; employeeArea: string; collected: number; note: string }>();

  collections
    .filter((row) => areaFilter && areaFilter !== "Tất cả" ? row.area === areaFilter : true)
    .forEach((row) => {
      const key = `${row.area}__${row.employee_id || row.employee_name}`;
      const existing = map.get(key) || {
        area: row.area,
        employeeName: row.employee_name || "Nhân viên ngoài địa bàn",
        employeeArea: row.employee_area || "Khác",
        collected: 0,
        note: "",
      };
      existing.collected += Number(row.collected || 0);
      if (row.note) existing.note = row.note;
      map.set(key, existing);
    });

  return Array.from(map.values()).sort((a, b) => b.collected - a.collected || a.employeeName.localeCompare(b.employeeName));
}

export function renewalTotals(rows: ReturnType<typeof renewalAreaRows>) {
  const totalRenewal = rows.reduce((acc, row) => acc + row.totalRenewal, 0);
  const collected = rows.reduce((acc, row) => acc + row.collected, 0);
  const remaining = Math.max(totalRenewal - collected, 0);
  const percent = totalRenewal > 0 ? Math.round((collected / totalRenewal) * 100) : 0;
  return { totalRenewal, collected, remaining, percent };
}


export function serviceTargetTotal(target?: AreaServiceTarget | null) {
  if (!target) return 0;
  return (
    Number(target.fiber_target || 0) +
    Number(target.mytv_target || 0) +
    Number(target.mesh_target || 0) +
    Number(target.camera_target || 0)
  );
}

export function serviceDoneTotal(values: { fiber?: number; mytv?: number; mesh?: number; camera?: number }) {
  return (
    Number(values.fiber || 0) +
    Number(values.mytv || 0) +
    Number(values.mesh || 0) +
    Number(values.camera || 0)
  );
}

export function serviceCompletion(summary: Pick<ReportSummary, "fiber" | "mytv" | "mesh" | "camera">, target?: AreaServiceTarget | null) {
  const done = serviceDoneTotal(summary);
  const total = serviceTargetTotal(target);
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return { done, total, percent };
}

export function percentBadgeClass(percent: number) {
  if (percent >= 100) return "bg-emerald-100 text-emerald-800 ring-emerald-200";
  if (percent >= 70) return "bg-amber-100 text-amber-800 ring-amber-200";
  return "bg-rose-100 text-rose-800 ring-rose-200";
}
