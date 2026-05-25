import { Link } from "react-router-dom";
import type { NavEntry } from "../../../../../types/NavItem";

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
    <div className="mt-2 border-t border-border pt-4">
      {extraEntries.map((entry) => {
        if (entry.kind === "item") {
          const active = pathname === entry.item.to;
          return (
            <div key={entry.item.to} className="mb-5 px-4">
              <Link
                to={entry.item.to}
                onClick={onSelect}
                className={`flex items-center gap-3 border p-3 transition-all active:scale-95 ${
                  active
                    ? "border-primary-300 bg-primary-50 text-primary-300"
                    : "border-border bg-ink-200 text-txt-2 hover:bg-ink-300"
                }`}
              >
                <span className={`[&_svg]:h-6 [&_svg]:w-6 ${active ? "text-primary-300" : "text-txt-3"}`}>
                  {entry.item.icon}
                </span>
                <span className="font-mono text-[13px] font-medium">{entry.item.label}</span>
              </Link>
            </div>
          );
        }

        return (
          <div key={entry.group.key} className="mb-5">
            <div className="flex items-center gap-2 px-4 pb-2 pt-2">
              {entry.group.icon && <span className="text-txt-3">{entry.group.icon}</span>}
              <p className="font-mono text-[10px] font-semibold tracking-widest text-txt-3 uppercase">
                {entry.group.label}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-x-2 gap-y-2 px-4">
              {entry.group.items.map((item) => {
                const active = pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onSelect}
                    className={`flex flex-col items-center gap-2 border p-3 transition-all active:scale-95 ${
                      active
                        ? "border-primary-300 bg-primary-50 text-primary-300"
                        : "border-border bg-ink-200 text-txt-2 hover:bg-ink-300"
                    }`}
                  >
                    <span className={`flex items-center justify-center [&_svg]:h-9 [&_svg]:w-9 ${active ? "text-primary-300" : "text-txt-3"}`}>
                      {item.icon}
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
