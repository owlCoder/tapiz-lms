export function SectionHeader({ num, title }: { num: string; title: string }) {
  return (
    <div className="flex items-baseline gap-3 mb-3 px-0.5">
      <span className="font-mono text-[11px] tracking-[.14em] text-signal-400">{num}</span>
      <span className="font-mono text-[11px] tracking-[.2em] uppercase text-txt-2 font-medium">{title}</span>
    </div>
  );
}
