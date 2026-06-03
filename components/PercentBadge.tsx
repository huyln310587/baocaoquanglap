import { percentBadgeClass } from "@/lib/reportMath";

export function PercentBadge({ percent }: { percent: number }) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-black ring-1 ${percentBadgeClass(percent)}`}>
      {percent}%
    </span>
  );
}
