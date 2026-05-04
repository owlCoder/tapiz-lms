export function Badge({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap`}
      style={{ background: `${color}18`, color }}
    >
      <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full text-[9px] font-bold shrink-0" style={{ background: `${color}30` }}>
        {count}
      </span>
      {label}
    </span>
  );
}

export function ValuePill({ value, variant }: { value: string | null; variant: "old" | "new" }) {
  if (value === null) {
    return <span className="text-[10px] text-gray-400 italic">prazno</span>;
  }
  if (variant === "old") {
    return (
      <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-red-50 text-red-600 line-through break-all max-w-full">
        {value}
      </span>
    );
  }
  return (
    <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-50 text-emerald-700 font-semibold break-all max-w-full">
      {value}
    </span>
  );
}
