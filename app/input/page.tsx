"use client";

import { useEffect, useMemo, useState } from "react";
import { BrandHeader } from "@/components/BrandHeader";
import { RoleGuard } from "@/components/RoleGuard";
import { LoadingBlock } from "@/components/LoadingBlock";
import { MonthFilter } from "@/components/MonthFilter";
import { currentMonthKey, formatMonthLabel, todayKey } from "@/lib/date";
import { deleteReport, getEmployees, getReports, replaceReportForEmployeeDate } from "@/lib/storage";
import { DailyReport, Employee, defaultReportAreaForEmployeeArea, REPORT_AREAS, ReportArea } from "@/lib/types";

const numberFields = [
  { name: "fiber", label: "Fiber mới" },
  { name: "mytv", label: "MyTV mới" },
  { name: "mesh", label: "Mesh Wifi" },
  { name: "camera", label: "Camera" },
] as const;

const emptyNumbers = {
  fiber: 0,
  mytv: 0,
  mesh: 0,
  camera: 0,
};

function yesterdayKey() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return todayKey(date);
}

function reportTotal(report: DailyReport) {
  return Number(report.fiber || 0) + Number(report.mytv || 0) + Number(report.mesh || 0) + Number(report.camera || 0);
}

function sortReportsNewestFirst(reports: DailyReport[]) {
  return [...reports].sort((a, b) => {
    const createdA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const createdB = b.created_at ? new Date(b.created_at).getTime() : 0;
    if (createdA !== createdB) return createdB - createdA;
    return String(b.report_date).localeCompare(String(a.report_date));
  });
}

export default function InputPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [reportMonth, setReportMonth] = useState(currentMonthKey());
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [loadingReports, setLoadingReports] = useState(true);
  const [existingCount, setExistingCount] = useState(0);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    report_id: "" as string | null,
    duplicate_ids: [] as string[],
    employee_id: "",
    report_date: todayKey(),
    report_area: "Ka Đơn" as ReportArea,
    ...emptyNumbers,
    note: "",
  });

  const selectedMonth = useMemo(() => currentMonthKey(new Date(form.report_date)), [form.report_date]);

  useEffect(() => {
    getEmployees()
      .then((data) => {
        const active = data.filter((employee) => employee.active);
        setEmployees(active);
        if (active[0]) {
          setForm((current) => ({
            ...current,
            employee_id: current.employee_id || active[0].id,
            report_area: current.employee_id ? current.report_area : defaultReportAreaForEmployeeArea(active[0].area, "Ka Đơn"),
          }));
        }
      })
      .catch((error) => {
        setMessage(error instanceof Error ? error.message : "Không tải được danh sách nhân viên.");
      })
      .finally(() => setLoadingEmployees(false));
  }, []);

  useEffect(() => {
    setReportMonth(selectedMonth);
  }, [selectedMonth]);

  async function refreshReports(monthKey = reportMonth) {
    setLoadingReports(true);
    try {
      const data = await getReports(monthKey);
      setReports(data);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không tải được số liệu đã nhập.");
    } finally {
      setLoadingReports(false);
    }
  }

  useEffect(() => {
    refreshReports(reportMonth);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportMonth]);

  useEffect(() => {
    if (!form.employee_id || !form.report_date) return;
    if (reportMonth !== selectedMonth) return;

    const selected = employees.find((employee) => employee.id === form.employee_id);
    const matched = reports.filter((report) =>
      report.employee_id === form.employee_id && report.report_date === form.report_date
    );

    setExistingCount(matched.length);

    if (matched.length > 0) {
      const ordered = sortReportsNewestFirst(matched);
      const primary = ordered[0];
      const total = ordered.reduce((sum, report) => ({
        fiber: sum.fiber + Number(report.fiber || 0),
        mytv: sum.mytv + Number(report.mytv || 0),
        mesh: sum.mesh + Number(report.mesh || 0),
        camera: sum.camera + Number(report.camera || 0),
      }), { ...emptyNumbers });

      setForm((current) => {
        if (current.employee_id !== form.employee_id || current.report_date !== form.report_date) return current;
        return {
          ...current,
          report_id: primary.id,
          duplicate_ids: ordered.slice(1).map((report) => report.id),
          report_area: primary.report_area || defaultReportAreaForEmployeeArea(selected?.area, current.report_area),
          ...total,
          note: ordered.length === 1
            ? (primary.note || "")
            : (primary.note || `Đã gộp ${ordered.length} dòng số liệu cũ để chỉnh sửa.`),
        };
      });
    } else {
      setForm((current) => {
        if (current.employee_id !== form.employee_id || current.report_date !== form.report_date) return current;
        return {
          ...current,
          report_id: null,
          duplicate_ids: [],
          report_area: defaultReportAreaForEmployeeArea(selected?.area, current.report_area),
          ...emptyNumbers,
          note: "",
        };
      });
    }
  }, [form.employee_id, form.report_date, employees, reports, reportMonth, selectedMonth]);

  function setDateAndMonth(dateValue: string) {
    setForm((current) => ({ ...current, report_date: dateValue }));
    setReportMonth(currentMonthKey(new Date(dateValue)));
  }

  function editReport(report: DailyReport) {
    const selected = employees.find((employee) => employee.id === report.employee_id);
    setForm({
      report_id: report.id,
      duplicate_ids: [],
      employee_id: report.employee_id,
      report_date: report.report_date,
      report_area: report.report_area || defaultReportAreaForEmployeeArea(selected?.area, "Ka Đơn"),
      fiber: Number(report.fiber || 0),
      mytv: Number(report.mytv || 0),
      mesh: Number(report.mesh || 0),
      camera: Number(report.camera || 0),
      note: report.note || "",
    });
    setReportMonth(currentMonthKey(new Date(report.report_date)));
    setExistingCount(1);
    setMessage(`Đã đưa số liệu ngày ${report.report_date} lên form để sửa. Sửa xong bấm Cập nhật PTM.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(report: DailyReport) {
    const employee = employees.find((item) => item.id === report.employee_id);
    const ok = window.confirm(`Xóa số liệu ngày ${report.report_date} của ${employee?.name || "nhân viên này"}?`);
    if (!ok) return;
    setDeletingId(report.id);
    setMessage("");
    try {
      await deleteReport(report.id);
      await refreshReports(currentMonthKey(new Date(report.report_date)));
      if (form.report_id === report.id) {
        setForm((current) => ({
          ...current,
          report_id: null,
          duplicate_ids: [],
          ...emptyNumbers,
          note: "",
        }));
        setExistingCount(0);
      }
      setMessage("Đã xóa dòng số liệu đã nhập.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không xóa được số liệu.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.employee_id) {
      setMessage("Vui lòng chọn nhân viên trước khi lưu.");
      return;
    }
    setSaving(true);
    setMessage("");
    const isUpdate = Boolean(form.report_id);
    const report: DailyReport = {
      id: form.report_id || crypto.randomUUID(),
      employee_id: form.employee_id,
      report_date: form.report_date,
      report_area: form.report_area,
      fiber: Number(form.fiber || 0),
      mytv: Number(form.mytv || 0),
      mesh: Number(form.mesh || 0),
      camera: Number(form.camera || 0),
      renewal: 0,
      payment: 0,
      note: form.note,
    };
    try {
      await replaceReportForEmployeeDate(report, form.duplicate_ids);
      setForm((current) => ({
        ...current,
        report_id: report.id,
        duplicate_ids: [],
        fiber: report.fiber,
        mytv: report.mytv,
        mesh: report.mesh,
        camera: report.camera,
        note: report.note || "",
      }));
      setExistingCount(1);
      await refreshReports(currentMonthKey(new Date(report.report_date)));
      setMessage(isUpdate ? "Đã cập nhật số liệu PTM. Các ô vẫn giữ số đã lưu để anh kiểm tra." : "Đã lưu số liệu PTM mới. Các ô vẫn giữ số vừa nhập để anh kiểm tra.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không lưu được số liệu.");
    } finally {
      setSaving(false);
    }
  }

  const selectedEmployee = employees.find((employee) => employee.id === form.employee_id);
  const currentTotal = useMemo(() =>
    form.fiber + form.mytv + form.mesh + form.camera,
    [form.fiber, form.mytv, form.mesh, form.camera]
  );

  const employeeById = useMemo(() => {
    const map = new Map<string, Employee>();
    employees.forEach((employee) => map.set(employee.id, employee));
    return map;
  }, [employees]);

  const recentReports = useMemo(() => sortReportsNewestFirst(reports).slice(0, 50), [reports]);
  const loading = loadingEmployees || loadingReports;

  return (
    <BrandHeader>
      <RoleGuard allowed={["admin", "manager"]}>
      <div className="mb-6">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-vnpt-700">Nhập PTM</p>
        <h2 className="mt-1 text-3xl font-black text-slate-950">Báo cáo phát triển mới</h2>
        <p className="mt-2 text-slate-500">
          Chọn đúng ngày và nhân viên, hệ thống sẽ tự hiện số đã nhập để anh sửa. Dữ liệu đã nhập trong tháng nằm ngay dưới form để dễ kiểm tra.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-3xl border border-white bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
          <div className="mb-5 rounded-2xl border border-vnpt-100 bg-vnpt-50 p-4 text-sm text-vnpt-900">
            {loading ? "Đang tải dữ liệu..." : existingCount > 0 ? (
              <span><b>Đang sửa số liệu PTM đã có.</b> Các ô bên dưới đang hiển thị số liệu hiện tại của nhân viên trong ngày đã chọn.</span>
            ) : (
              <span><b>Chưa có số liệu PTM ngày này.</b> Anh nhập số mới rồi bấm lưu.</span>
            )}
          </div>

          <div className="mb-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setDateAndMonth(todayKey())}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:border-vnpt-200 hover:text-vnpt-700"
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => setDateAndMonth(yesterdayKey())}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:border-vnpt-200 hover:text-vnpt-700"
            >
              Hôm qua
            </button>
            <button
              type="button"
              onClick={() => refreshReports(reportMonth)}
              className="rounded-2xl border border-vnpt-100 bg-vnpt-50 px-4 py-2 text-sm font-bold text-vnpt-800 hover:bg-vnpt-100"
            >
              Tải lại dữ liệu
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-700">
              Ngày báo cáo
              <input
                type="date"
                value={form.report_date}
                onChange={(event) => setDateAndMonth(event.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Nhân viên
              <select
                value={form.employee_id}
                onChange={(event) => setForm({ ...form, employee_id: event.target.value })}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
              >
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>{employee.name} - nhóm {employee.area}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Địa bàn phát sinh PTM
              <select
                value={form.report_area}
                onChange={(event) => setForm({ ...form, report_area: event.target.value as ReportArea })}
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
              >
                {REPORT_AREAS.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {numberFields.map((field) => (
              <label key={field.name} className="block text-sm font-semibold text-slate-700">
                {field.label}
                <input
                  type="number"
                  min="0"
                  value={form[field.name]}
                  onChange={(event) => setForm({ ...form, [field.name]: Number(event.target.value) })}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-lg font-bold outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
                />
              </label>
            ))}
          </div>

          <label className="mt-5 block text-sm font-semibold text-slate-700">
            Ghi chú PTM
            <textarea
              value={form.note}
              onChange={(event) => setForm({ ...form, note: event.target.value })}
              rows={4}
              className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-vnpt-200 focus:border-vnpt-500 focus:ring-4"
              placeholder="Ví dụ: Khách hẹn lắp ngày mai, cần hỗ trợ kỹ thuật..."
            />
          </label>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              disabled={saving || loading}
              className="rounded-2xl bg-vnpt-600 px-5 py-3 font-bold text-white shadow-sm transition hover:bg-vnpt-700 disabled:bg-slate-300"
            >
              {saving ? "Đang lưu..." : form.report_id ? "Cập nhật PTM" : "Lưu PTM"}
            </button>
            <button
              type="button"
              onClick={() => setForm((current) => ({ ...current, ...emptyNumbers, note: "" }))}
              className="rounded-2xl border border-slate-200 bg-white px-5 py-3 font-bold text-slate-700 shadow-sm transition hover:border-vnpt-200 hover:text-vnpt-700"
            >
              Đưa các số về 0
            </button>
            <button
              type="button"
              onClick={() => setForm((current) => ({
                ...current,
                report_id: null,
                duplicate_ids: [],
                ...emptyNumbers,
                note: "",
              }))}
              className="rounded-2xl border border-slate-200 bg-white px-5 py-3 font-bold text-slate-700 shadow-sm transition hover:border-vnpt-200 hover:text-vnpt-700"
            >
              Nhập dòng mới
            </button>
          </div>
          {message ? <p className="mt-4 text-sm font-semibold text-vnpt-700">{message}</p> : null}
        </section>

        <aside className="rounded-3xl border border-white bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
          <h3 className="text-lg font-black text-slate-950">Thông tin đang nhập</h3>
          <div className="mt-4 space-y-3 text-sm">
            <p><span className="font-semibold text-slate-500">Tháng:</span> {currentMonthKey(new Date(form.report_date))}</p>
            <p><span className="font-semibold text-slate-500">Nhân viên:</span> {selectedEmployee?.name || "Chưa chọn"}</p>
            <p><span className="font-semibold text-slate-500">Bộ phận:</span> {selectedEmployee?.department || "-"}</p>
            <p><span className="font-semibold text-slate-500">Nhân viên thuộc khu vực/nhóm:</span> {selectedEmployee?.area || "-"}</p>
            <p><span className="font-semibold text-slate-500">Địa bàn phát sinh PTM:</span> {form.report_area}</p>
            <p><span className="font-semibold text-slate-500">Trạng thái:</span> {form.report_id ? "Đang sửa số liệu cũ" : "Nhập số liệu mới"}</p>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-slate-100">
            <div className="bg-slate-50 px-4 py-3 text-sm font-black text-slate-700">Số liệu đang hiện trên form</div>
            <div className="divide-y divide-slate-100 text-sm">
              {numberFields.map((field) => (
                <div key={field.name} className="flex items-center justify-between px-4 py-3">
                  <span className="text-slate-500">{field.label}</span>
                  <b className="text-slate-950">{form[field.name]}</b>
                </div>
              ))}
              <div className="flex items-center justify-between bg-vnpt-50 px-4 py-3">
                <span className="font-semibold text-vnpt-900">Tổng PTM đang nhập</span>
                <b className="text-vnpt-900">{currentTotal}</b>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-vnpt-50 p-4 text-sm text-vnpt-900">
            Khi cần kiểm tra số liệu hôm qua, bấm nút <b>Hôm qua</b> hoặc xem bảng <b>Số liệu đã nhập trong tháng</b> bên dưới.
          </div>
        </aside>
      </form>

      <section className="mt-6 overflow-hidden rounded-3xl border border-white bg-white shadow-sm ring-1 ring-slate-100">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h3 className="text-lg font-black text-slate-950">Số liệu đã nhập trong {formatMonthLabel(reportMonth)}</h3>
            <p className="mt-1 text-sm text-slate-500">
              Bảng này giúp kiểm tra nhanh số liệu đã lưu. Bấm <b>Sửa</b> để đưa dòng đó lên form, hoặc <b>Xóa</b> nếu nhập nhầm.
            </p>
          </div>
          <MonthFilter value={reportMonth} onChange={setReportMonth} />
        </div>

        {loadingReports ? (
          <div className="p-5"><LoadingBlock /></div>
        ) : recentReports.length === 0 ? (
          <div className="p-8 text-center text-sm font-semibold text-slate-500">Chưa có số liệu PTM nào trong tháng này.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Ngày</th>
                  <th className="px-5 py-3">Nhân viên</th>
                  <th className="px-5 py-3">Nhóm</th>
                  <th className="px-5 py-3">Địa bàn PTM</th>
                  <th className="px-5 py-3">Fiber</th>
                  <th className="px-5 py-3">MyTV</th>
                  <th className="px-5 py-3">Mesh</th>
                  <th className="px-5 py-3">Cam</th>
                  <th className="px-5 py-3">Tổng</th>
                  <th className="px-5 py-3">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentReports.map((report) => {
                  const employee = employeeById.get(report.employee_id);
                  return (
                    <tr key={report.id} className={form.report_id === report.id ? "bg-vnpt-50" : undefined}>
                      <td className="px-5 py-4 font-semibold text-slate-700">{report.report_date}</td>
                      <td className="px-5 py-4 font-bold text-slate-950">{employee?.name || "Không rõ nhân viên"}</td>
                      <td className="px-5 py-4">{employee?.area || "-"}</td>
                      <td className="px-5 py-4">{report.report_area || employee?.area || "-"}</td>
                      <td className="px-5 py-4">{report.fiber}</td>
                      <td className="px-5 py-4">{report.mytv}</td>
                      <td className="px-5 py-4">{report.mesh}</td>
                      <td className="px-5 py-4">{report.camera}</td>
                      <td className="px-5 py-4 font-bold text-vnpt-700">{reportTotal(report)}</td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => editReport(report)}
                            className="rounded-xl bg-vnpt-600 px-3 py-2 text-xs font-bold text-white hover:bg-vnpt-700"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === report.id}
                            onClick={() => handleDelete(report)}
                            className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                          >
                            {deletingId === report.id ? "Đang xóa" : "Xóa"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
          </RoleGuard>
    </BrandHeader>
  );
}
