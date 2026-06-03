"use client";

import { useEffect, useState } from "react";
import { BrandHeader } from "@/components/BrandHeader";
import { RoleGuard } from "@/components/RoleGuard";
import { EMPLOYEE_AREAS, DEPARTMENTS, EmployeeArea, Department, Employee } from "@/lib/types";
import { getEmployees, saveEmployee } from "@/lib/storage";

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    department: "Kỹ thuật" as Department,
    area: "Quảng Lập" as EmployeeArea,
    role: "staff" as "staff" | "manager" | "admin",
  });

  async function load() {
    const data = await getEmployees();
    setEmployees(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function addEmployee(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.name.trim()) {
      setMessage("Vui lòng nhập họ tên nhân viên.");
      return;
    }
    await saveEmployee({
      id: crypto.randomUUID(),
      name: form.name.trim(),
      phone: form.phone.trim(),
      department: form.department,
      area: form.area,
      role: form.role,
      active: true,
    });
    setForm({ name: "", phone: "", department: "Kỹ thuật", area: "Quảng Lập", role: "staff" });
    setMessage("Đã thêm nhân viên.");
    await load();
  }

  async function toggleActive(employee: Employee) {
    await saveEmployee({ ...employee, active: !employee.active });
    await load();
  }

  return (
    <BrandHeader>
      <RoleGuard allowed={["admin", "manager"]}>
      <div className="mb-6">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-vnpt-700">Nhân viên</p>
        <h2 className="mt-1 text-3xl font-black text-slate-950">Quản lý nhân viên địa bàn</h2>
        <p className="mt-2 text-slate-500">Thêm kỹ thuật, kinh doanh địa bàn, nhóm Quảng Lập/Proh hoặc nhân viên Khác để nhập số liệu.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <form onSubmit={addEmployee} className="rounded-3xl border border-white bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
          <h3 className="text-lg font-black text-slate-950">Thêm nhân viên</h3>
          <div className="mt-5 space-y-4">
            <label className="block text-sm font-semibold text-slate-700">
              Họ tên
              <input
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                placeholder="Ví dụ: Nguyễn Văn A"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Số điện thoại
              <input
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                placeholder="091..."
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Bộ phận
              <select
                value={form.department}
                onChange={(event) => setForm({ ...form, department: event.target.value as Department })}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
              >
                {DEPARTMENTS.map((department) => <option key={department}>{department}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Khu vực quản lý / Nhóm
              <select
                value={form.area}
                onChange={(event) => setForm({ ...form, area: event.target.value as EmployeeArea })}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
              >
                {EMPLOYEE_AREAS.map((area) => <option key={area}>{area}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Quyền
              <select
                value={form.role}
                onChange={(event) => setForm({ ...form, role: event.target.value as "staff" | "manager" | "admin" })}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
              >
                <option value="staff">Nhân viên</option>
                <option value="manager">Quản lý địa bàn</option>
                <option value="admin">Quản trị</option>
              </select>
            </label>
          </div>
          <button className="mt-6 w-full rounded-2xl bg-vnpt-600 px-5 py-3 font-bold text-white shadow-sm hover:bg-vnpt-700">
            Thêm nhân viên
          </button>
          {message ? <p className="mt-3 text-sm font-semibold text-vnpt-700">{message}</p> : null}
        </form>

        <section className="overflow-hidden rounded-3xl border border-white bg-white shadow-sm ring-1 ring-slate-100">
          <div className="border-b border-slate-100 p-5">
            <h3 className="text-lg font-bold text-slate-950">Danh sách nhân viên</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Họ tên</th>
                  <th className="px-5 py-3">Bộ phận</th>
                  <th className="px-5 py-3">Khu vực/Nhóm</th>
                  <th className="px-5 py-3">SĐT</th>
                  <th className="px-5 py-3">Quyền</th>
                  <th className="px-5 py-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((employee) => (
                  <tr key={employee.id}>
                    <td className="px-5 py-4 font-bold text-slate-950">{employee.name}</td>
                    <td className="px-5 py-4">{employee.department}</td>
                    <td className="px-5 py-4">{employee.area}</td>
                    <td className="px-5 py-4">{employee.phone || "-"}</td>
                    <td className="px-5 py-4">{employee.role === "admin" ? "Quản trị" : employee.role === "manager" ? "Quản lý địa bàn" : "Nhân viên"}</td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => toggleActive(employee)}
                        className={`rounded-full px-3 py-1 text-xs font-black ${employee.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}
                      >
                        {employee.active ? "Đang dùng" : "Tạm khóa"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
          </RoleGuard>
    </BrandHeader>
  );
}
