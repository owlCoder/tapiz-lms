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
    return <span className="text-[10px] italic" style={{ color: "var(--color-txt-4)" }}>prazno</span>;
  }
  if (variant === "old") {
    return (
      <span className="inline-block px-1.5 py-0.5 text-[10px] font-mono line-through break-all max-w-full" style={{ background: "rgba(255,122,77,0.12)", color: "var(--color-warn)" }}>
        {value}
      </span>
    );
  }
  return (
    <span className="inline-block px-1.5 py-0.5 text-[10px] font-mono font-semibold break-all max-w-full" style={{ background: "rgba(77,214,163,0.15)", color: "var(--color-good)" }}>
      {value}
    </span>
  );
}
