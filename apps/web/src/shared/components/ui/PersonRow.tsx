import type { ReactNode } from "react";
import { ActionMenu, Ellipsis, type ActionMenuItem } from "@tapizlabs/ui";

interface PersonRowProps {
  firstName: string;
  lastName: string;
  /** Facts under the name, in order. Empty values are skipped. */
  meta: Array<string | null | undefined>;
  /** Only for what needs attention, such as an inactive account. */
  badge?: ReactNode;
  /** Takes the place of the initials, such as a selection checkbox. */
  leading?: ReactNode;
  /** The one action that is used so often that it stays visible. */
  action?: ReactNode;
  menuLabel: string;
  menu: ActionMenuItem[];
}

/** One account in a list: who it is, a line of facts and what can be done. */
export function PersonRow({ firstName, lastName, meta, badge, leading, action, menuLabel, menu }: PersonRowProps) {
  return (
    <li className="flex items-center gap-3 border-t border-(--tapiz-card-border) px-4 py-3">
      {leading ?? (
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--tapiz-bg-surface-muted) text-xs font-bold uppercase text-txt-2 max-[380px]:hidden">
          {firstName.charAt(0)}
          {lastName.charAt(0)}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="truncate text-sm font-semibold text-txt-1">{firstName} {lastName}</p>
          {badge}
        </div>
        <p className="truncate text-xs text-txt-3">{meta.filter(Boolean).join(" · ")}</p>
      </div>
      {action}
      <ActionMenu buttonIconOnly buttonVariant="ghost" icon={<Ellipsis size={16} />} label={menuLabel} items={menu} />
    </li>
  );
}
