import * as Icon from "@tapizlabs/ui";

export function DocumentTemplateOption({ name, description, icon, active, onSelect, onOpen }: { name: string; description: string; icon: React.ReactNode; active: boolean; onSelect: () => void; onOpen: () => void }) {
  return <button type="button" role="radio" aria-checked={active} onClick={onSelect} onDoubleClick={onOpen} className={`group relative grid min-h-24 min-w-0 grid-cols-[2.5rem_minmax(0,1fr)] items-start gap-3 overflow-hidden rounded-2xl border p-3.5 text-left transition-all duration-150 ${active ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) shadow-sm ring-1 ring-(--tapiz-selected-border)" : "border-border/55 bg-ink-100/55 hover:-translate-y-0.5 hover:border-border-hi hover:bg-ink-100"}`}>
    <span className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${active ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1" : "border-border/45 bg-ink-200/75 text-txt-3 group-hover:text-txt-2"}`}>{icon}</span>
    <span className="min-w-0 pt-0.5"><span className={`block truncate text-xs-plus font-semibold ${active ? "text-txt-1" : "text-txt-2"}`}>{name}</span><span className="mt-1 line-clamp-2 block text-2xs leading-4 text-txt-4">{description}</span></span>
    {active ? <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-(--tapiz-selected) text-(--tapiz-selected-fg) shadow-sm"><Icon.Check size={12} /></span> : null}
  </button>;
}
