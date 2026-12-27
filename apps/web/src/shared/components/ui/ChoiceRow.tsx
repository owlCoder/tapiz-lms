interface ChoiceRowProps {
  label: string;
  hint?: string;
  checked: boolean;
  onSelect: () => void;
}

/** One choice of a single-choice list; the whole row is the radio button. */
export function ChoiceRow({ label, hint, checked, onSelect }: ChoiceRowProps) {
  return (
    <li className="border-t border-border first:border-t-0">
      <button type="button" role="radio" aria-checked={checked} onClick={onSelect} className={`flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left ${checked ? "bg-ink-300" : "hover:bg-(--tapiz-bg-soft)"}`}>
        <span aria-hidden="true" className={`size-4.5 shrink-0 rounded-full bg-ink-200 ${checked ? "border-5 border-(--tapiz-selected)" : "border border-border-hi"}`} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-txt-1">{label}</span>
          {hint && <span className="block truncate text-xs text-txt-3">{hint}</span>}
        </span>
      </button>
    </li>
  );
}
