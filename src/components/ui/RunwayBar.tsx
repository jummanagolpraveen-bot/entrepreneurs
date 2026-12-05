export function RunwayBar({ months }: { months: number | null }) {
  const totalSegments = 6;
  const filledSegments =
    months === null ? 0 : Math.min(totalSegments, Math.max(0, Math.round(months)));

  const getSegmentColor = (index: number) => {
    if (months === null || index >= filledSegments) {
      return 'bg-white/25 dark:bg-white/15';
    }
    if (months < 1.5) return 'bg-red-300';
    if (months < 3) return 'bg-amber-300';
    return 'bg-emerald-200';
  };

  return (
    <div className="mt-4" aria-label="6-month cash runway indicator">
      <div className="grid grid-cols-6 gap-1.5">
        {Array.from({ length: totalSegments }).map((_, idx) => (
          <div
            key={idx}
            className={`h-2.5 rounded-full transition-colors ${getSegmentColor(idx)}`}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] font-medium text-emerald-100/90">
        <span>0 mo</span>
        <span>3 mo</span>
        <span>6+ mo</span>
      </div>
    </div>
  );
}
