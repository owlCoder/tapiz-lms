import { useState } from "react";
import * as Icon from "@tapizlabs/ui";
import { MaterialCard } from "./MaterialCard";
import type { FolderSectionProps } from "./types";

export function FolderSection({ folder, materials }: FolderSectionProps) {
  const [collapsed, setCollapsed] = useState(false);
  const label = folder || "Ostalo";

  return (
    <section className="overflow-hidden rounded-2xl border border-border/60 bg-ink-100/45 shadow-sm">
      <button
        type="button"
        aria-expanded={!collapsed}
        onClick={() => setCollapsed((prev) => !prev)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-primary-300/6"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
          <Icon.Layers size={15} />
        </span>
        <span className="flex-1 text-sm font-semibold text-txt-1">{label}</span>
        <span className="rounded-full bg-ink-300/80 px-2 py-0.5 text-xs text-txt-4">
          {materials.length} {materials.length === 1 ? "stavka" : "stavki"}
        </span>
        {collapsed ? (
          <Icon.ChevronDown size={12} className="text-txt-4" />
        ) : (
          <Icon.ChevronUp size={12} className="text-txt-4" />
        )}
      </button>

      <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${collapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"}`}>
        <div className="overflow-hidden">
          <div className="flex flex-col gap-2 border-t border-border/50 p-3">
          {materials.map((material) => (
            <MaterialCard key={material.id} material={material} />
          ))}
          </div>
        </div>
      </div>
    </section>
  );
}
