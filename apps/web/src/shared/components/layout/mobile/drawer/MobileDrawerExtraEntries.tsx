import { Link } from "react-router-dom";
import type { NavEntry } from "../../../../../types/NavItem";
import { MobileNavIcon } from "./MobileNavIcon";

interface MobileDrawerExtraEntriesProps {
  extraEntries: NavEntry[];
  pathname: string;
  onSelect: () => void;
}

export function MobileDrawerExtraEntries({
  extraEntries,
  pathname,
  onSelect,
}: MobileDrawerExtraEntriesProps) {
  if (extraEntries.length === 0) {
    return null;
  }

  return (
    <div className="mt-1 border-t border-border/60 pt-3">
      {extraEntries.map((entry) => {
        if (entry.kind === "item") {
          const active = pathname === entry.item.to;
          return (
            <div key={entry.item.to} className="mb-3 px-4">
              <Link
                to={entry.item.to}
                onClick={onSelect}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 shadow-sm transition-[background-color,border-color] active:scale-95 ${
                  active
                    ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"
                    : "border-border/55 bg-ink-300/30 text-txt-3 hover:bg-ink-300/60 hover:text-txt-1"
                }`}
              >
                <MobileNavIcon
                  icon={entry.item.icon}
                  locked={false}
                  sizeClassName="h-6 w-6 [&_svg]:h-6 [&_svg]:w-6"
                  active={active}
                />
                <span className="text-xs-plus font-medium">{entry.item.label}</span>
              </Link>
            </div>
          );
        }

        return (
          <div key={entry.group.key} className="mb-3">
            <div className="flex items-center gap-2 px-4 pb-1.5 pt-1">
              {entry.group.icon && <span className="text-txt-3">{entry.group.icon}</span>}
              <p className="text-2xs font-semibold text-txt-3">
                {entry.group.label}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-1.5 px-4">
              {entry.group.items.map((item) => {
                const itemDisabled = !!item.disabled;
                const active = !itemDisabled && pathname === item.to;
                const className = `flex items-center gap-2.5 rounded-xl border px-3 py-2.5 shadow-sm transition-[background-color,border-color] ${
                  itemDisabled
                    ? "cursor-not-allowed border-border/55 bg-ink-300/30 text-txt-4 opacity-50"
                    : active
                      ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1 active:scale-95"
                      : "border-border/55 bg-ink-300/30 text-txt-3 hover:bg-ink-300/60 hover:text-txt-1 active:scale-95"
                }`;
                const content = (
                  <>
                    <MobileNavIcon
                      icon={item.icon}
                      locked={itemDisabled}
                      sizeClassName="h-4.5 w-4.5 shrink-0 [&_svg]:h-4.5 [&_svg]:w-4.5"
                      active={active}
                    />
                    <span className="truncate text-xs font-medium leading-tight">
                      {item.label}
                    </span>
                  </>
                );

                if (itemDisabled) {
                  return (
                    <span key={item.to} aria-disabled="true" className={className}>
                      {content}
                    </span>
                  );
                }

                return (
                  <Link key={item.to} to={item.to} onClick={onSelect} className={className}>
                    {content}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
