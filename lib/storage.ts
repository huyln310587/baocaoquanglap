import { supabase, isSupabaseConfigured } from "./supabase";
import { seedAreaRenewals, seedAreaServiceTargets, seedEmployees, seedReports, seedTargets } from "./mockData";
import { AreaRenewal, AreaServiceTarget, DailyReport, Employee, MonthlyTarget, RenewalEmployeeCollection } from "./types";

const EMPLOYEES_KEY = "vnpt_employees";
const REPORTS_KEY = "vnpt_reports";
const TARGETS_KEY = "vnpt_targets";
const AREA_RENEWALS_KEY = "vnpt_area_renewals";
const AREA_SERVICE_TARGETS_KEY = "vnpt_area_service_targets";
const RENEWAL_EMPLOYEE_COLLECTIONS_KEY = "vnpt_renewal_employee_collections";

function isBrowser() {
  return typeof window !== "undefined";
}

function readLocal<T>(key: string, seed: T[]): T[] {
  if (!isBrowser()) return seed;
  const stored = window.localStorage.getItem(key);
  if (!stored) {
    window.localStorage.setItem(key, JSON.stringify(seed));
    return seed;
  }
  try {
    return JSON.parse(stored) as T[];
  } catch {
    window.localStorage.setItem(key, JSON.stringify(seed));
    return seed;
  }
}

function writeLocal<T>(key: string, data: T[]) {
  if (!isBrowser()) return;
  window.localStorage.setItem(key, JSON.stringify(data));
}

function removeDemoReports(reports: DailyReport[]) {
  return reports.filter((report) =>
    !String(report.id || "").startsWith("report-") &&
    !String(report.note || "").toLowerCase().includes("dữ liệu mẫu")
  );
}


export async function getEmployees(): Promise<Employee[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("employees")
      .select("*")
      .order("area", { ascending: true })
      .order("name", { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []) as Employee[];
  }
  return readLocal<Employee>(EMPLOYEES_KEY, seedEmployees);
}

export async function saveEmployee(employee: Employee): Promise<Employee> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("employees")
      .upsert(employee)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Employee;
  }
  const employees = readLocal<Employee>(EMPLOYEES_KEY, seedEmployees);
  const existing = employees.findIndex((item) => item.id === employee.id);
  if (existing >= 0) employees[existing] = employee;
  else employees.push(employee);
  writeLocal(EMPLOYEES_KEY, employees);
  return employee;
}

export async function getReports(monthKey?: string): Promise<DailyReport[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase.from("daily_reports").select("*").order("report_date", { ascending: false });
    if (monthKey) {
      query = query.gte("report_date", `${monthKey}-01`).lt("report_date", nextMonthStart(monthKey));
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []) as DailyReport[];
  }
  const reports = removeDemoReports(readLocal<DailyReport>(REPORTS_KEY, seedReports));
  writeLocal(REPORTS_KEY, reports);
  return monthKey ? reports.filter((report) => report.report_date.startsWith(monthKey)) : reports;
}

export async function saveReport(report: DailyReport): Promise<DailyReport> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("daily_reports")
      .upsert(report)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as DailyReport;
  }
  const reports = readLocal<DailyReport>(REPORTS_KEY, seedReports);
  const existing = reports.findIndex((item) => item.id === report.id);
  if (existing >= 0) reports[existing] = report;
  else reports.push(report);
  writeLocal(REPORTS_KEY, reports);
  return report;
}

export async function replaceReportForEmployeeDate(report: DailyReport, duplicateIds: string[] = []): Promise<DailyReport> {
  if (isSupabaseConfigured && supabase) {
    if (duplicateIds.length > 0) {
      const { error: deleteError } = await supabase
        .from("daily_reports")
        .delete()
        .in("id", duplicateIds);
      if (deleteError) throw new Error(deleteError.message);
    }

    const { data, error } = await supabase
      .from("daily_reports")
      .upsert(report)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as DailyReport;
  }

  const reports = removeDemoReports(readLocal<DailyReport>(REPORTS_KEY, seedReports));
  const withoutDuplicates = reports.filter((item) => !duplicateIds.includes(item.id));
  const existing = withoutDuplicates.findIndex((item) => item.id === report.id);
  if (existing >= 0) withoutDuplicates[existing] = report;
  else withoutDuplicates.push(report);
  writeLocal(REPORTS_KEY, withoutDuplicates);
  return report;
}


export async function deleteReport(reportId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("daily_reports")
      .delete()
      .eq("id", reportId);
    if (error) throw new Error(error.message);
    return;
  }

  const reports = removeDemoReports(readLocal<DailyReport>(REPORTS_KEY, seedReports));
  writeLocal(REPORTS_KEY, reports.filter((item) => item.id !== reportId));
}

export async function getTargets(monthKey?: string): Promise<MonthlyTarget[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase.from("monthly_targets").select("*").order("target_month", { ascending: false });
    if (monthKey) query = query.eq("target_month", monthKey);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []) as MonthlyTarget[];
  }
  const targets = readLocal<MonthlyTarget>(TARGETS_KEY, seedTargets);
  return monthKey ? targets.filter((target) => target.target_month === monthKey) : targets;
}

export async function saveTarget(target: MonthlyTarget): Promise<MonthlyTarget> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("monthly_targets")
      .upsert(target)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as MonthlyTarget;
  }
  const targets = readLocal<MonthlyTarget>(TARGETS_KEY, seedTargets);
  const existing = targets.findIndex((item) => item.id === target.id);
  if (existing >= 0) targets[existing] = target;
  else targets.push(target);
  writeLocal(TARGETS_KEY, targets);
  return target;
}

export async function getAreaRenewals(monthKey?: string): Promise<AreaRenewal[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase.from("area_renewals").select("*").order("area", { ascending: true });
    if (monthKey) query = query.eq("target_month", monthKey);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []) as AreaRenewal[];
  }
  const rows = readLocal<AreaRenewal>(AREA_RENEWALS_KEY, seedAreaRenewals);
  return monthKey ? rows.filter((row) => row.target_month === monthKey) : rows;
}

export async function saveAreaRenewal(row: AreaRenewal): Promise<AreaRenewal> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("area_renewals")
      .upsert(row)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as AreaRenewal;
  }
  const rows = readLocal<AreaRenewal>(AREA_RENEWALS_KEY, seedAreaRenewals);
  const existing = rows.findIndex((item) => item.id === row.id || (item.target_month === row.target_month && item.area === row.area));
  if (existing >= 0) rows[existing] = row;
  else rows.push(row);
  writeLocal(AREA_RENEWALS_KEY, rows);
  return row;
}

export async function getRenewalEmployeeCollections(monthKey?: string): Promise<RenewalEmployeeCollection[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from("renewal_employee_collections")
      .select("*")
      .order("area", { ascending: true })
      .order("collected", { ascending: false });
    if (monthKey) query = query.eq("target_month", monthKey);
    const { data, error } = await query;
    if (error) {
      if (String(error.message || "").includes("does not exist")) return [];
      throw new Error(error.message);
    }
    return (data || []) as RenewalEmployeeCollection[];
  }
  const rows = readLocal<RenewalEmployeeCollection>(RENEWAL_EMPLOYEE_COLLECTIONS_KEY, []);
  return monthKey ? rows.filter((row) => row.target_month === monthKey) : rows;
}

export async function saveRenewalEmployeeCollection(row: RenewalEmployeeCollection): Promise<RenewalEmployeeCollection> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("renewal_employee_collections")
      .upsert(row)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as RenewalEmployeeCollection;
  }
  const rows = readLocal<RenewalEmployeeCollection>(RENEWAL_EMPLOYEE_COLLECTIONS_KEY, []);
  const existing = rows.findIndex((item) => item.id === row.id);
  if (existing >= 0) rows[existing] = row;
  else rows.push(row);
  writeLocal(RENEWAL_EMPLOYEE_COLLECTIONS_KEY, rows);
  return row;
}

export async function deleteRenewalEmployeeCollection(rowId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("renewal_employee_collections")
      .delete()
      .eq("id", rowId);
    if (error) throw new Error(error.message);
    return;
  }
  const rows = readLocal<RenewalEmployeeCollection>(RENEWAL_EMPLOYEE_COLLECTIONS_KEY, []);
  writeLocal(RENEWAL_EMPLOYEE_COLLECTIONS_KEY, rows.filter((item) => item.id !== rowId));
}

export function emptyAreaServiceTarget(monthKey: string): AreaServiceTarget {
  return {
    id: crypto.randomUUID(),
    target_month: monthKey,
    fiber_target: 0,
    mytv_target: 0,
    mesh_target: 0,
    camera_target: 0,
    note: "",
  };
}

export async function getAreaServiceTarget(monthKey: string): Promise<AreaServiceTarget | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("area_service_targets")
      .select("*")
      .eq("target_month", monthKey)
      .limit(1);
    if (error) {
      // Cho phép dashboard vẫn mở nếu anh chưa chạy SQL V12; trang Chỉ tiêu sẽ báo khi lưu.
      if (String(error.message || "").includes("does not exist")) return null;
      throw new Error(error.message);
    }
    return ((data || [])[0] || null) as AreaServiceTarget | null;
  }
  const rows = readLocal<AreaServiceTarget>(AREA_SERVICE_TARGETS_KEY, seedAreaServiceTargets);
  return rows.find((row) => row.target_month === monthKey) || null;
}

export async function saveAreaServiceTarget(row: AreaServiceTarget): Promise<AreaServiceTarget> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("area_service_targets")
      .upsert(row, { onConflict: "target_month" })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as AreaServiceTarget;
  }
  const rows = readLocal<AreaServiceTarget>(AREA_SERVICE_TARGETS_KEY, seedAreaServiceTargets);
  const existing = rows.findIndex((item) => item.id === row.id || item.target_month === row.target_month);
  if (existing >= 0) rows[existing] = row;
  else rows.push(row);
  writeLocal(AREA_SERVICE_TARGETS_KEY, rows);
  return row;
}

export function resetDemoData() {
  if (!isBrowser()) return;
  writeLocal(EMPLOYEES_KEY, seedEmployees);
  writeLocal(REPORTS_KEY, []);
  writeLocal(TARGETS_KEY, []);
  writeLocal(AREA_RENEWALS_KEY, []);
  writeLocal(AREA_SERVICE_TARGETS_KEY, []);
  writeLocal(RENEWAL_EMPLOYEE_COLLECTIONS_KEY, []);
}

function nextMonthStart(monthKey: string) {
  const [yearRaw, monthRaw] = monthKey.split("-").map(Number);
  const date = new Date(yearRaw, monthRaw, 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}-01`;
}
