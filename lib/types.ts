export type Department = "Kỹ thuật" | "Kinh doanh";
export type Area = "Ka Đơn" | "Ka Đô" | "Proh" | "Quảng Lập";
export type OtherReportArea = "Địa bàn khác";
export type ReportArea = Area | OtherReportArea;
export type EmployeeArea = Area | "Quảng Lập/Proh" | "Khác";
export type UserRole = "admin" | "manager" | "staff";

export type Profile = {
  id: string;
  email?: string | null;
  full_name?: string | null;
  role: UserRole;
  department?: Department | null;
  area?: EmployeeArea | null;
  created_at?: string;
};

export type Employee = {
  id: string;
  user_id?: string | null;
  name: string;
  phone?: string | null;
  department: Department;
  area: EmployeeArea;
  role: UserRole;
  active: boolean;
  created_at?: string;
};

export type DailyReport = {
  id: string;
  employee_id: string;
  report_date: string;
  report_area?: ReportArea | null;
  fiber: number;
  mytv: number;
  mesh: number;
  camera: number;
  // Hai cột này giữ lại để tương thích database cũ, nhưng từ bản V10 không nhập Gia hạn tại báo cáo nhân viên nữa.
  renewal: number;
  payment: number;
  note?: string | null;
  created_at?: string;
};

export type MonthlyTarget = {
  id: string;
  employee_id: string;
  target_month: string;
  development_target?: number;
  fiber_target: number;
  mytv_target: number;
  mesh_target: number;
  camera_target: number;
  renewal_target: number;
  payment_target: number;
  created_at?: string;
};

export type AreaRenewal = {
  id: string;
  target_month: string;
  area: Area;
  total_renewal: number;
  // Đã Thu có tiền của Khu vực Quản lý.
  // Từ bản V20, cột này nhập riêng và không cộng chung với phiếu Gia hạn theo nhân viên.
  collected: number;
  note?: string | null;
  created_at?: string;
};

export type RenewalEmployeeCollection = {
  id: string;
  target_month: string;
  area: Area;
  employee_id?: string | null;
  employee_name: string;
  employee_area?: EmployeeArea | "Ngoài địa bàn" | null;
  collected: number;
  note?: string | null;
  created_at?: string;
};

export type AreaServiceTarget = {
  id: string;
  target_month: string;
  fiber_target: number;
  mytv_target: number;
  mesh_target: number;
  camera_target: number;
  note?: string | null;
  created_at?: string;
};

export type ReportSummary = {
  fiber: number;
  mytv: number;
  mesh: number;
  camera: number;
  renewal: number;
  payment: number;
  totalDone: number;
  totalTarget: number;
  percent: number;
  convertedDone: number;
  convertedTarget: number;
  convertedPercent: number;
};

export const AREAS: Area[] = ["Ka Đơn", "Ka Đô", "Proh", "Quảng Lập"];
export const OTHER_REPORT_AREA: OtherReportArea = "Địa bàn khác";
export const REPORT_AREAS: ReportArea[] = [...AREAS, OTHER_REPORT_AREA];
export const EMPLOYEE_AREAS: EmployeeArea[] = [...AREAS, "Quảng Lập/Proh", "Khác"];
export function isManagedArea(value: unknown): value is Area {
  return AREAS.includes(value as Area);
}
export function isReportArea(value: unknown): value is ReportArea {
  return REPORT_AREAS.includes(value as ReportArea);
}

export function defaultReportAreaForEmployeeArea(value: unknown, fallback: ReportArea = "Ka Đơn"): ReportArea {
  if (isManagedArea(value)) return value;
  if (value === "Quảng Lập/Proh") return "Quảng Lập";
  return fallback;
}
export const DEPARTMENTS: Department[] = ["Kỹ thuật", "Kinh doanh"];
export const USER_ROLES: UserRole[] = ["admin", "manager", "staff"];
