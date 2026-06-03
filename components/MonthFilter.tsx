export function MonthFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex w-full flex-col gap-2 text-sm font-semibold text-slate-700 sm:w-auto">
      Tháng báo cáo
      <input
        type="month"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none ring-vnpt-200 transition focus:border-vnpt-500 focus:ring-4"
      />
    </label>
  );
}
