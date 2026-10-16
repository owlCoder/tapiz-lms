import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { MaterialRow } from "./MaterialRow";
import type { FolderGroupProps } from "./types";

export function FolderGroup({
  folder,
  materials,
  subjectId,
  invalidateKey,
  folderSuggestions,
  editingId,
  onStartEdit,
  onCancelEdit,
  onDelete,
  onReorder,
}: FolderGroupProps) {
  const { t } = useTranslation("subjects");
  const [collapsed, setCollapsed] = useState(false);
  const label = folder || "Ostalo";

  const move = (index: number, direction: -1 | 1) => {
    const next = [...materials];
    const swapIndex = index + direction;
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
    onReorder(folder, next.map((material) => material.id));
  };

  return (
    <div className="flex flex-col gap-1">
      <Surface padding="none" className="overflow-hidden">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="flex w-full items-center gap-2 px-3 py-2.5 text-left transition-colors hover:bg-(--tapiz-selected-soft)"
        >
          <Icon.Layers size={14} className="text-txt-3" />
          <span className="flex-1 text-sm font-semibold text-txt-2">{label}</span>
          <span className="text-xs text-txt-4">
            {t("materials.item_other", { count: materials.length })}
          </span>
          {collapsed ? (
            <Icon.ChevronDown size={13} className="text-txt-4" />
          ) : (
            <Icon.ChevronUp size={13} className="text-txt-4" />
          )}
        </button>
      </Surface>

      {!collapsed && (
        <div className="flex flex-col gap-1 pl-3">
          {materials.map((material, index) => (
            <MaterialRow
              key={material.id}
              material={material}
              subjectId={subjectId}
              invalidateKey={invalidateKey}
              folderSuggestions={folderSuggestions}
              isEditing={editingId === material.id}
              isFirst={index === 0}
              isLast={index === materials.length - 1}
              onStartEdit={() => onStartEdit(material.id)}
              onCancelEdit={onCancelEdit}
              onDelete={() => onDelete(material.id)}
              onMoveUp={() => move(index, -1)}
              onMoveDown={() => move(index, 1)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
