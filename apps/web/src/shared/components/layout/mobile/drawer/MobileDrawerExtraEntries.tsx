import type { NavEntry } from "../../../../../types/NavItem";
import { MobileDrawerLink } from "./MobileDrawerLink";

interface MobileDrawerExtraEntriesProps {
  extraEntries: NavEntry[];
  pathname: string;
  onSelect: () => void;
}

export function MobileDrawerExtraEntries({ extraEntries, pathname, onSelect }: MobileDrawerExtraEntriesProps) {
  if (extraEntries.length === 0) {
    return null;
  }

  const singles = extraEntries.flatMap((entry) => (entry.kind === "item" ? [entry.item] : []));
  const groups = extraEntries.flatMap((entry) => (entry.kind === "item" ? [] : [entry.group]));

  return (
    <div className="mt-1 space-y-3 border-t border-border/60 px-4 pb-3 pt-3">
      {singles.length > 0 && (
        <div className="grid grid-cols-2 gap-1.5">
          {singles.map((item) => (
            <MobileDrawerLink key={item.to} item={item} pathname={pathname} onSelect={onSelect} />
          ))}
        </div>
      )}
      {groups.map((group) => (
        <div key={group.key}>
          <div className="flex items-center gap-2 pb-1.5">
            {group.icon && <span className="text-txt-3">{group.icon}</span>}
            <p className="text-2xs font-semibold text-txt-3">{group.label}</p>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {group.items.map((item) => (
              <MobileDrawerLink key={item.to} item={item} pathname={pathname} onSelect={onSelect} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
