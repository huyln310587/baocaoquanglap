"use client";

function escapeCsv(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export function ExportCsvButton({
  filename,
  rows,
}: {
  filename: string;
  rows: Record<string, unknown>[];
}) {
  function exportCsv() {
    if (!rows.length) return;

    const headers = Object.keys(rows[0]);
    const csv = [
      headers.map(escapeCsv).join(","),
      ...rows.map((row) =>
        headers.map((header) => escapeCsv(row[header])).join(",")
      ),
    ].join("\n");

    const blob = new Blob(["\ufeff" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      onClick={exportCsv}
      disabled={!rows.length}
      className="rounded-2xl bg-vnpt-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-vnpt-700 disabled:cursor-not-allowed disabled:bg-slate-300"
    >
      Xuất Excel/CSV
    </button>
  );
}
