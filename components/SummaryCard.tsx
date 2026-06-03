export function SummaryCard({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="rounded-3xl border border-white bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-black text-slate-950">{value}</p>
      {note ? <p className="mt-2 text-sm text-slate-500">{note}</p> : null}
    </div>
  );
}
