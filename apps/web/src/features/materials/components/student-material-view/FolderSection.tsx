import { useState } from "react";
import * as Icon from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { MaterialCard } from "./MaterialCard";
import type { FolderSectionProps } from "./types";

export function FolderSection({ folder, materials }: FolderSectionProps) {
  const { t } = useTranslation("subjects");
  const [collapsed, setCollapsed] = useState(false);
  const Chevron = collapsed ? Icon.ChevronDown : Icon.ChevronUp;

  return (
    <section className="overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)">
      <button type="button" aria-expanded={!collapsed} onClick={() => setCollapsed((prev) => !prev)} className="flex min-h-12 w-full cursor-pointer items-center gap-2 px-4 py-2.5 text-left">
        <Icon.Layers size={16} aria-hidden className="shrink-0" />
        <span className="min-w-0 flex-1 truncate text-base font-semibold text-txt-1">{folder || t("materials.otherFolder")}</span>
        <span className="text-xs text-txt-3">{t("materials.itemCount", { count: materials.length })}</span>
        <Chevron size={14} aria-hidden className="shrink-0 text-txt-4" />
      </button>
      {!collapsed && (
        <ul>
          {materials.map((material) => (
            <MaterialCard key={material.id} material={material} />
          ))}
        </ul>
      )}
    </section>
  );
}
