interface StatusBadgeProps {
  label: string;
  color: string;
}

export function StatusBadge({ label, color }: StatusBadgeProps) {
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 font-mono text-[9px] font-bold tracking-widest"
      style={{ color, background: `${color}18`, border: `1px solid ${color}40` }}
    >
      {label.toUpperCase()}
    </span>
  );
}
