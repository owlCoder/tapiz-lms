import { Check } from "@tapizlabs/ui";

/** The box of a row that is itself the checkbox. */
export function CheckMark({ checked }: { checked: boolean }) {
  return (
    <span aria-hidden="true" className={`grid size-4.5 shrink-0 place-items-center rounded-[5px] border ${checked ? "border-(--tapiz-selected) bg-(--tapiz-selected) text-(--tapiz-selected-fg)" : "border-border-hi bg-ink-200"}`}>
      {checked && <Check size={12} />}
    </span>
  );
}
