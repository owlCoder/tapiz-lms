import { useState } from "react";
import * as Icon from "../../../../shared/components/icons";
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
        className="flex w-full items-center gap-2 border border-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-2 py-1.5 text-left"
      >
        <Icon.Layers size={13} className="text-[var(--color-primary-300)]" />
        <span className="flex-1 text-xs font-semibold text-[var(--color-txt-2)]">{label}</span>
        <span className="text-[10px] text-[var(--color-txt-4)]">
          {materials.length} {materials.length === 1 ? "stavka" : "stavki"}
        </span>
        {collapsed ? (
          <Icon.ChevronDown size={12} className="text-[var(--color-txt-4)]" />
        ) : (
          <Icon.ChevronUp size={12} className="text-[var(--color-txt-4)]" />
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
