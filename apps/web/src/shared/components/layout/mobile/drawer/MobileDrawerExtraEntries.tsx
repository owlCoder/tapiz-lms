import { Link } from "react-router-dom";
import { LockIcon } from "@tapizlabs/ui";
import type { NavEntry } from "../../../../../types/NavItem";
import { usePlan } from "../../../../../features/plan";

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
  const { hasFeature } = usePlan();
  if (extraEntries.length === 0) {
    return null;
  }

  return (
    <div className="mt-2 border-t border-border pt-4">
      {extraEntries.map((entry) => {
        if (entry.kind === "item") {
          const active = pathname === entry.item.to;
          const locked = !!(entry.item.requiredFeature && !hasFeature(entry.item.requiredFeature));
          return (
            <div key={entry.item.to} className="mb-5 px-4">
              <Link
                to={entry.item.to}
                onClick={onSelect}
                className={`flex items-center gap-3 border p-3 transition-all active:scale-95 ${
                  active
                    ? "border-primary-300 bg-primary-50 text-primary-300"
                    : locked
                      ? "border-border bg-ink-200 text-txt-4 opacity-70 hover:bg-ink-300"
                      : "border-border bg-ink-200 text-txt-2 hover:bg-ink-300"
                }`}
              >
                <span className={`[&_svg]:h-6 [&_svg]:w-6 ${active ? "text-primary-300" : "text-txt-3"}`}>
                  {entry.item.icon}
                </span>
                <span className="font-mono text-[13px] font-medium">{entry.item.label}</span>
                {locked && <span className="ml-auto text-txt-4"><LockIcon size={12} /></span>}
              </Link>
            </div>
          );
        }

        const groupLocked = !!(entry.group.requiredFeature && !hasFeature(entry.group.requiredFeature));
        return (
          <div key={entry.group.key} className="mb-5">
            <div className="flex items-center gap-2 px-4 pb-2 pt-2">
              {entry.group.icon && <span className="text-txt-3">{entry.group.icon}</span>}
              <p className="font-mono text-[10px] font-semibold tracking-widest text-txt-3 uppercase">
                {entry.group.label}
              </p>
              {groupLocked && <span className="ml-auto text-txt-4"><LockIcon size={11} /></span>}
            </div>
            <div className="grid grid-cols-3 gap-x-2 gap-y-2 px-4">
              {entry.group.items.map((item) => {
                const active = pathname === item.to;
                const locked = groupLocked || !!(item.requiredFeature && !hasFeature(item.requiredFeature));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onSelect}
                    className={`flex flex-col items-center gap-2 border p-3 transition-all active:scale-95 ${
                      active
                        ? "border-primary-300 bg-primary-50 text-primary-300"
                        : locked
                          ? "border-border bg-ink-200 text-txt-4 opacity-70 hover:bg-ink-300"
                          : "border-border bg-ink-200 text-txt-2 hover:bg-ink-300"
                    }`}
                  >
                    <span className={`relative flex items-center justify-center [&_svg]:h-9 [&_svg]:w-9 ${active ? "text-primary-300" : "text-txt-3"}`}>
                      {item.icon}
                      {locked && (
                        <span className="absolute -right-1 -top-1 text-current">
                          <LockIcon size={11} />
                        </span>
                      )}
                    </span>
                    <span className="text-center font-mono text-[11px] font-medium leading-tight">
                      {item.label}
                    </span>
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
