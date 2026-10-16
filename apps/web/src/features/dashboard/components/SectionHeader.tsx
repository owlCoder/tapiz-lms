export function SectionHeader({ title }: { title: string }) {
  return (
    <div className="mb-3.5 flex items-center gap-4 px-0.5">
      <h2 className="font-editorial shrink-0 text-xl text-txt-1 sm:text-[1.375rem]">{title}</h2>
      <span aria-hidden="true" className="h-px flex-1 bg-border/70" />
    </div>
  );
}
