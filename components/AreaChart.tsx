"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ReportSummary } from "@/lib/types";

export function AreaChart({ rows }: { rows: { area: string; summary: ReportSummary }[] }) {
  const data = rows.map((row) => ({
    name: row.area,
    Fiber: row.summary.fiber,
    MyTV: row.summary.mytv,
    Mesh: row.summary.mesh,
    Camera: row.summary.camera,
  }));

  return (
    <div className="h-80 rounded-3xl border border-white bg-white p-4 shadow-sm ring-1 ring-slate-100">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-950">Biểu đồ phát triển mới theo địa bàn</h2>
        <p className="text-xs font-semibold text-slate-500">Không hiển thị Gia Hạn trong biểu đồ này</p>
      </div>
      <ResponsiveContainer width="100%" height="85%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Bar dataKey="Fiber" fill="#0b87d8" />
          <Bar dataKey="MyTV" fill="#14b8a6" />
          <Bar dataKey="Mesh" fill="#f59e0b" />
          <Bar dataKey="Camera" fill="#ef4444" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
