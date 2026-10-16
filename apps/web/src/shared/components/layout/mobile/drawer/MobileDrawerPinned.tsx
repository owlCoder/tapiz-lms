import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { NavEntry } from "../../../../../types/NavItem";
import { flattenNav, usePinnedPages } from "../../../../../features/personalization";
import { MobileNavIcon } from "./MobileNavIcon";

/** Pinned pages at the top of the phone drawer (pinning itself happens in the desktop menu). */
export function MobileDrawerPinned({ entries, pathname, onSelect }: { entries: NavEntry[]; pathname: string; onSelect: () => void }) {
  const { t } = useTranslation("common");
  const { pins } = usePinnedPages();
  const items = useMemo(() => {
    const leaves = flattenNav(entries);
    return pins.map((to) => leaves.find((leaf) => leaf.to === to)).filter((leaf) => leaf !== undefined);
  }, [entries, pins]);

  if (items.length === 0) return null;

  return (
    <div className="mb-3">
      <p className="px-4 pb-1.5 pt-1 text-2xs font-semibold text-txt-3">{t("nav.pinned")}</p>
      <div className="grid grid-cols-2 gap-2 px-4">
        {items.map((item) => {
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onSelect}
              className={`flex min-w-0 items-center gap-2.5 rounded-xl border px-3 py-2.5 ${
                active ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1" : "border-border/55 bg-ink-300/30 text-txt-2"
              }`}
            >
              <MobileNavIcon icon={item.icon} locked={false} sizeClassName="h-5 w-5 [&_svg]:h-5 [&_svg]:w-5" active={active} />
              <span className="truncate text-xs-plus font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
