import { CheckMark } from "../../../../shared/components/ui/CheckMark";

interface MissingRowProps {
  name: string;
  index: string;
  checked: boolean;
  onToggle: () => void;
}

/** A student who was not there, ticked to be recorded together with others. */
export function MissingRow({ name, index, checked, onToggle }: MissingRowProps) {
  return (
    <li className="border-t border-(--tapiz-card-border) first:border-t-0">
      <button type="button" role="checkbox" aria-checked={checked} onClick={onToggle} className="flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left hover:bg-(--tapiz-hover)">
        <CheckMark checked={checked} />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-txt-1">{name}</span>
        <span className="text-xs tabular-nums text-txt-3">{index}</span>
      </button>
    </li>
  );
}
