import { Check } from "@stative/ui";

interface ChoiceRowProps {
  title: string;
  detail?: string;
  checked: boolean;
  onSelect: () => void;
}

/** One answer of a single choice, drawn as a line of a list. */
export function ChoiceRow({ title, detail, checked, onSelect }: ChoiceRowProps) {
  return (
    <li className="border-t border-(--tapiz-card-border) first:border-t-0">
      <button
        type="button"
        aria-pressed={checked}
        onClick={onSelect}
        className={`flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left ${checked ? "bg-(--tapiz-selected-soft)" : "hover:bg-(--tapiz-hover)"}`}
      >
        <span aria-hidden="true" className={`grid size-4.5 shrink-0 place-items-center rounded-full border ${checked ? "border-transparent bg-(--tapiz-selected) text-(--tapiz-selected-fg)" : "border-(--tapiz-control-border)"}`}>
          {checked ? <Check size={11} /> : null}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-txt-1">{title}</span>
          {detail ? <span className="block truncate text-xs text-txt-3">{detail}</span> : null}
        </span>
      </button>
    </li>
  );
}
