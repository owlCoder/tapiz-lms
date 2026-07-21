export function SectionHeader({ num, title }: { num: string; title: string }) {
  return (
    <div className="mb-3 flex items-center gap-3 px-0.5">
      <span aria-hidden="true" className="h-5 w-1 rounded-full bg-primary-300" />
      <span className="text-[10px] font-semibold text-signal-400">{num}</span>
      <h2 className="font-display text-lg font-semibold tracking-tight text-txt-1">{title}</h2>
    </div>
  );
}
