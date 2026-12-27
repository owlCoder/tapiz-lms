import type { ReactNode } from "react";
import { ActionMenu, Ellipsis, type ActionMenuItem } from "@tapizlabs/ui";

interface EntityRowProps {
  /** Short code or an icon, in the tile before the name. */
  mark: ReactNode;
  title: string;
  meta?: string;
  badge?: ReactNode;
  selected?: boolean;
  /** Makes the name area a button, such as a row that opens a list beside it. */
  onSelect?: () => void;
  menuLabel: string;
  menu: ActionMenuItem[];
}

/** One record in a list: a mark, its name, a line about it and what can be done. */
export function EntityRow({ mark, title, meta, badge, selected = false, onSelect, menuLabel, menu }: EntityRowProps) {
  const body = (
    <>
      <span aria-hidden="true" className="grid h-9 min-w-9 max-w-20 shrink-0 place-items-center overflow-hidden whitespace-nowrap rounded-lg bg-(--tapiz-bg-surface-muted) px-1.5 text-3xs font-bold text-txt-2">
        {mark}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="truncate text-sm font-semibold text-txt-1">{title}</span>
          {badge}
        </span>
        {meta ? <span className="block truncate text-xs text-txt-3">{meta}</span> : null}
      </span>
    </>
  );

  return (
    <li className={`flex items-center gap-3 border-t border-(--tapiz-card-border) pr-4 ${selected ? "bg-(--tapiz-selected-soft)" : ""}`}>
      {onSelect ? (
        <button type="button" aria-pressed={selected} onClick={onSelect} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-3 pl-4 text-left">
          {body}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-4">{body}</div>
      )}
      <ActionMenu buttonIconOnly buttonVariant="ghost" icon={<Ellipsis size={16} />} label={menuLabel} items={menu} />
    </li>
  );
}
