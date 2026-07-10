export function SectionHeader({ num, title }: { num: string; title: string }) {
  return (
    <div className="flex items-baseline gap-3 mb-3 px-0.5">
      <span className="text-[11px] font-semibold text-signal-400">{num}</span>
      <span className="text-[11px] text-txt-2 font-medium uppercase tracking-wide">{title}</span>
    </div>
  );
}
