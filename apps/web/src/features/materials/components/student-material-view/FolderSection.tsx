import { useState } from "react";
import * as Icon from "@tapizlabs/ui";
import { MaterialCard } from "./MaterialCard";
import type { FolderSectionProps } from "./types";

export function FolderSection({ folder, materials }: FolderSectionProps) {
  const [collapsed, setCollapsed] = useState(false);
  const label = folder || "Ostalo";

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={() => setCollapsed((prev) => !prev)}
        className="rounded-lg flex w-full items-center gap-2 border border-border bg-ink-200 px-2 py-1.5 text-left transition-colors hover:border-primary-300/30 hover:bg-primary-300/8"
      >
        <Icon.Layers size={13} className="text-primary-300" />
        <span className="flex-1 text-xs font-semibold text-txt-2">{label}</span>
        <span className="text-[10px] text-txt-4">
          {materials.length} {materials.length === 1 ? "stavka" : "stavki"}
        </span>
        {collapsed ? (
          <Icon.ChevronDown size={12} className="text-txt-4" />
        ) : (
          <Icon.ChevronUp size={12} className="text-txt-4" />
        )}
      </button>

      {!collapsed && (
        <div className="flex flex-col gap-1 pl-3">
          {materials.map((material) => (
            <MaterialCard key={material.id} material={material} />
          ))}
        </div>
      )}
    </div>
  );
}

