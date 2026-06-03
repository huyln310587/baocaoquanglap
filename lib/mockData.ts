import { AreaRenewal, AreaServiceTarget, DailyReport, Employee, MonthlyTarget } from "./types";
import { currentMonthKey, todayKey } from "./date";

export const seedEmployees: Employee[] = [
  {
    id: "emp-kt-kadon",
    name: "Kỹ thuật Ka Đơn",
    phone: "",
    department: "Kỹ thuật",
    area: "Ka Đơn",
    role: "staff",
    active: true,
  },
  {
    id: "emp-kd-kadon",
    name: "Kinh doanh Ka Đơn",
    phone: "",
    department: "Kinh doanh",
    area: "Ka Đơn",
    role: "staff",
    active: true,
  },
  {
    id: "emp-kt-kado",
    name: "Kỹ thuật Ka Đô",
    phone: "",
    department: "Kỹ thuật",
    area: "Ka Đô",
    role: "staff",
    active: true,
  },
  {
    id: "emp-kd-proh",
    name: "Kinh doanh Proh",
    phone: "",
    department: "Kinh doanh",
    area: "Proh",
    role: "staff",
    active: true,
  },
  {
    id: "emp-ql-quanglap",
    name: "Quản lý Quảng Lập",
    phone: "",
    department: "Kinh doanh",
    area: "Quảng Lập",
    role: "admin",
    active: true,
  },
];

export const seedReports: DailyReport[] = [];

export const seedTargets: MonthlyTarget[] = [];
export const seedAreaRenewals: AreaRenewal[] = [];
export const seedAreaServiceTargets: AreaServiceTarget[] = [];
