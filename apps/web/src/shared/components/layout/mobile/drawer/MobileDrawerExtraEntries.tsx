import { Link } from "react-router-dom";
import { Lock } from "@tapizlabs/ui";
import type { NavEntry } from "../../../../../types/NavItem";
import { usePlan } from "../../../../../features/plan";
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
                className={`flex items-center gap-3 rounded-xl border p-3 transition-all active:scale-95 ${
                  active
                    ? "border-primary-300 bg-tint-lavender text-primary-300"
                    : locked
                      ? "border-border bg-ink-200 text-txt-4 opacity-70 hover:bg-ink-300"
                      : "border-border bg-ink-200 text-txt-3 hover:bg-ink-300 hover:text-txt-1"
                }`}
              >
                <MobileNavIcon
                  icon={entry.item.icon}
                  locked={locked}
                  sizeClassName="h-6 w-6 [&_svg]:h-6 [&_svg]:w-6"
                  active={active}
                />
                <span className="text-[13px] font-medium">{entry.item.label}</span>
              </Link>
            </div>
          );
        }

        const groupLocked = !!(entry.group.requiredFeature && !hasFeature(entry.group.requiredFeature));
        return (
          <div key={entry.group.key} className="mb-5">
            <div className="flex items-center gap-2 px-4 pb-2 pt-2">
              {entry.group.icon && <span className="text-txt-3">{entry.group.icon}</span>}
              <p className="text-[11px] font-semibold text-txt-3">
                {entry.group.label}
              </p>
              {groupLocked && <span className="ml-auto text-txt-4"><Lock size={11} /></span>}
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
                    className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition-all active:scale-95 ${
                      active
                        ? "border-primary-300 bg-tint-lavender text-primary-300"
                        : locked
                          ? "border-border bg-ink-200 text-txt-4 opacity-70 hover:bg-ink-300"
                          : "border-border bg-ink-200 text-txt-3 hover:bg-ink-300 hover:text-txt-1"
                    }`}
                  >
                    <MobileNavIcon
                      icon={item.icon}
                      locked={locked}
                      sizeClassName="h-9 w-9 [&_svg]:h-9 [&_svg]:w-9"
                      active={active}
                    />
                    <span className="text-center text-[12px] font-medium leading-tight">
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
