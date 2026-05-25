import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MaterialForm } from "./MaterialForm";
import { MaterialAttachmentList } from "./MaterialAttachmentList";
import { MaterialPublicLinkDialog } from "./MaterialPublicLinkDialog";
import { ConfirmDialog } from "../../../shared/components/ui/modals/ConfirmDialog";
import { Button } from "../../../shared/components/ui/forms/Button";
import * as Icon from "../../../shared/components/icons";
import { qk } from "../../../shared/queryKeys";
import { materialService } from "../services/materialService";
import { useToast } from "../../../shared/hooks/useToast";
import { SkeletonMaterialList } from "../../../shared/components/ui/skeleton/PageSkeletons";
import type { MaterialDetailDto } from "../models/MaterialDetailDto";
import type { MaterialSummaryDto } from "../models/MaterialSummaryDto";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min  = Math.floor(diff / 60000);
  if (min < 1)  return "upravo";
  if (min < 60) return `pre ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24)   return `pre ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7)    return `pre ${d} d`;
  return new Date(iso).toLocaleDateString("sr-RS");
}

interface MaterialRowProps {
  material: MaterialSummaryDto;
  isEditing: boolean;
  isFirst: boolean;
  isLast: boolean;
  subjectId: number;
  invalidateKey: unknown[];
  folderSuggestions: string[];
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

function MaterialRow({
  material, isEditing, isFirst, isLast, subjectId, invalidateKey,
  folderSuggestions, onStartEdit, onCancelEdit, onDelete, onMoveUp, onMoveDown,
}: MaterialRowProps) {
  const { t } = useTranslation("subjects");
  const [editMaterial, setEditMaterial]       = useState<MaterialDetailDto | null>(null);
  const [loadingEdit, setLoadingEdit]         = useState(false);
  const [showPublicLink, setShowPublicLink]   = useState(false);
  const { showToast } = useToast();

  const handleDownload = async (attachmentId: number) => {
    try {
      const res = await materialService.getDownloadUrl(attachmentId);
      if (res.data?.url) window.open(res.data.url, "_blank", "noopener");
    } catch {
      showToast(t("materials.uploadError"), false);
    }
  };

  const handleStartEdit = async () => {
    setLoadingEdit(true);
    try {
      const res = await materialService.get(material.id);
      setEditMaterial(res.data);
      onStartEdit();
    } finally {
      setLoadingEdit(false);
    }
  };

  const handleDone = () => {
    setEditMaterial(null);
    onCancelEdit();
  };

  return (
    <>
    <div style={{ border: "1px solid var(--color-border-hi)", background: "var(--color-ink-200)" }}>
      <div className="flex flex-col sm:flex-row sm:items-start gap-3 px-4 py-3">
        {/* Reorder arrows */}
        <div className="flex flex-col gap-0.5 shrink-0 self-start pt-0.5">
          <button
            type="button"
            disabled={isFirst}
            onClick={onMoveUp}
            className="p-0.5 rounded disabled:opacity-25 hover:opacity-70 transition-opacity"
            title={t("materials.moveUp")}
          >
            <Icon.ChevronUp size={13} style={{ color: "var(--color-txt-4)" }} />
          </button>
          <button
            type="button"
            disabled={isLast}
            onClick={onMoveDown}
            className="p-0.5 rounded disabled:opacity-25 hover:opacity-70 transition-opacity"
            title={t("materials.moveDown")}
          >
            <Icon.ChevronDown size={13} style={{ color: "var(--color-txt-4)" }} />
          </button>
        </div>

        {/* Icon + body */}
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div
            className="p-2 shrink-0 mt-0.5"
            style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.12)" }}
          >
            <Icon.Layers size={14} style={{ color: "var(--color-primary-300)" }} />
          </div>

          <div className="flex-1 min-w-0 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
                {material.title}
              </span>
            </div>

            {material.description && (
              <p className="text-xs line-clamp-2" style={{ color: "var(--color-txt-3)" }}>
                {material.description}
              </p>
            )}

            <div className="flex items-center gap-3 text-[11px]" style={{ color: "var(--color-txt-4)" }}>
              <span>{timeAgo(material.createdAt)}</span>
              {material.attachmentCount > 0 && (
                <span className="flex items-center gap-1">
                  <Icon.FileText size={10} />
                  {t("materials.item_other", { count: material.attachmentCount })}
                </span>
              )}
            </div>

            {material.attachments.length > 0 && (
              <div className="mt-0.5">
                <MaterialAttachmentList attachments={material.attachments} onDownload={handleDownload} />
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div
          className="flex items-center gap-2 shrink-0 self-start pl-9 sm:pl-0"
          onClick={e => e.stopPropagation()}
        >
          <Button
            variant="secondary"
            size="xs"
            icon={loadingEdit ? undefined : <Icon.Edit size={11} />}
            loading={loadingEdit}
            onClick={handleStartEdit}
          >
            {t("materials.edit")}
          </Button>
          <Button variant="secondary" size="xs" onClick={() => setShowPublicLink(true)}>{t("materials.publicLink.button")}</Button>
          <Button variant="danger" size="xs" icon={<Icon.Trash size={11} />} onClick={onDelete}>{t("materials.delete")}</Button>
        </div>

        {showPublicLink && (
          <MaterialPublicLinkDialog materialId={material.id} onClose={() => setShowPublicLink(false)} />
        )}
      </div>

      {isEditing && editMaterial && (
        <MaterialForm
          subjectId={subjectId}
          material={editMaterial}
          onDone={handleDone}
          onCancel={handleDone}
          invalidateKey={invalidateKey}
          folderSuggestions={folderSuggestions}
          inline
        />
      )}
    </div>
    </>
  );
}

interface FolderGroupProps {
  folder: string;
  materials: MaterialSummaryDto[];
  subjectId: number;
  invalidateKey: unknown[];
  folderSuggestions: string[];
  editingId: number | null;
  onStartEdit: (id: number) => void;
  onCancelEdit: () => void;
  onDelete: (id: number) => void;
  onReorder: (folder: string, orderedIds: number[]) => void;
}

function FolderGroup({
  folder, materials, subjectId, invalidateKey, folderSuggestions,
  editingId, onStartEdit, onCancelEdit, onDelete, onReorder,
}: FolderGroupProps) {
  const { t } = useTranslation("subjects");
  const [collapsed, setCollapsed] = useState(false);
  const label = folder || "Ostalo";

  const move = (index: number, direction: -1 | 1) => {
    const next = [...materials];
    const swapIdx = index + direction;
    [next[index], next[swapIdx]] = [next[swapIdx], next[index]];
    onReorder(folder, next.map(m => m.id));
  };

  return (
    <div className="flex flex-col gap-1">
      {/* Folder header */}
      <button
        type="button"
        onClick={() => setCollapsed(p => !p)}
        className="flex items-center gap-2 px-2 py-1.5 w-full text-left"
        style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
      >
        <Icon.Layers size={13} style={{ color: "var(--color-primary-300)" }} />
        <span className="text-xs font-semibold flex-1" style={{ color: "var(--color-txt-2)" }}>
          {label}
        </span>
        <span className="text-[10px]" style={{ color: "var(--color-txt-4)" }}>
          {t("materials.item_other", { count: materials.length })}
        </span>
        {collapsed
          ? <Icon.ChevronDown size={12} style={{ color: "var(--color-txt-4)" }} />
          : <Icon.ChevronUp size={12} style={{ color: "var(--color-txt-4)" }} />
        }
      </button>

      {!collapsed && (
        <div className="flex flex-col gap-1 pl-3">
          {materials.map((m, i) => (
            <MaterialRow
              key={m.id}
              material={m}
              subjectId={subjectId}
              invalidateKey={invalidateKey}
              folderSuggestions={folderSuggestions}
              isEditing={editingId === m.id}
              isFirst={i === 0}
              isLast={i === materials.length - 1}
              onStartEdit={() => onStartEdit(m.id)}
              onCancelEdit={onCancelEdit}
              onDelete={() => onDelete(m.id)}
              onMoveUp={() => move(i, -1)}
              onMoveDown={() => move(i, 1)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface AssistantMaterialListProps {
  subjectId: number;
}

export function AssistantMaterialList({ subjectId }: AssistantMaterialListProps) {
  const { t } = useTranslation("subjects");
  const qc = useQueryClient();

  const [showNew, setShowNew]     = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteId, setDeleteId]   = useState<number | null>(null);

  const invalidateKey = ["materials", "subject", subjectId];

  const { data: allMaterials = [], isLoading } = useQuery({
    queryKey: qk.materialsGrouped(subjectId),
    queryFn: () => materialService.listBySubjectGrouped(subjectId).then(r => r.data),
    placeholderData: prev => prev,
    staleTime: 2 * 60 * 1000,
  });

  const total = allMaterials.length;

  // Collect unique non-empty folder names for autocomplete
  const folderSuggestions = [...new Set(allMaterials.map(m => m.folder).filter(Boolean))].sort((a, b) => a.localeCompare(b, "sr"));

  // Group by folder
  const grouped = new Map<string, MaterialSummaryDto[]>();
  for (const m of allMaterials) {
    const key = m.folder ?? "";
    const list = grouped.get(key) ?? [];
    list.push(m);
    grouped.set(key, list);
  }
  // Sort folders: named first (alphabetically), then empty ("Ostalo")
  const sortedFolders = [...grouped.keys()].sort((a, b) => {
    if (a === "" && b !== "") return 1;
    if (b === "" && a !== "") return -1;
    return a.localeCompare(b, "sr");
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => materialService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: invalidateKey });
      setDeleteId(null);
    },
  });

  const reorderMutation = useMutation({
    mutationFn: (orderedIds: number[]) => materialService.reorder(orderedIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: invalidateKey });
    },
  });

  const handleReorder = (_folder: string, orderedIds: number[]) => {
    reorderMutation.mutate(orderedIds);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-xs mt-0.5" style={{ color: "var(--color-txt-4)" }}>
          {total} {total === 1 ? "materijal" : total < 5 ? "materijala" : "materijala"}
        </p>
        {!showNew && (
          <Button
            variant="primary"
            icon={<Icon.Plus size={15} />}
            onClick={() => { setShowNew(true); setEditingId(null); }}
          >
            {t("materials.new")}
          </Button>
        )}
      </div>

      {/* Inline new material form */}
      {showNew && (
        <MaterialForm
          subjectId={subjectId}
          material={null}
          onDone={() => { setShowNew(false); qc.invalidateQueries({ queryKey: invalidateKey }); }}
          onCancel={() => setShowNew(false)}
          invalidateKey={invalidateKey}
          folderSuggestions={folderSuggestions}
        />
      )}

      {/* Loading */}
      {isLoading && allMaterials.length === 0 && <SkeletonMaterialList count={4} />}

      {/* Empty state */}
      {!isLoading && allMaterials.length === 0 && !showNew && (
        <div className="py-8 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
          <Icon.Layers size={26} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>
            {t("materials.emptyState")}
          </p>
        </div>
      )}

      {/* Grouped folders */}
      {allMaterials.length > 0 && (
        <div
          className="flex flex-col gap-3"
          style={{ opacity: isLoading ? 0.6 : 1, transition: "opacity 0.15s" }}
        >
          {sortedFolders.map(folder => (
            <FolderGroup
              key={folder}
              folder={folder}
              materials={grouped.get(folder)!}
              subjectId={subjectId}
              invalidateKey={invalidateKey}
              folderSuggestions={folderSuggestions}
              editingId={editingId}
              onStartEdit={(id) => { setEditingId(id); setShowNew(false); }}
              onCancelEdit={() => setEditingId(null)}
              onDelete={(id) => setDeleteId(id)}
              onReorder={handleReorder}
            />
          ))}
        </div>
      )}

      {/* Delete confirm */}
      {deleteId != null && (
        <ConfirmDialog
          title={t("materials.deleteTitle")}
          description={t("materials.deleteDesc")}
          confirmLabel={t("materials.delete")}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteId)}
          onCancel={() => setDeleteId(null)}
          icon={<Icon.Trash size={16} />}
          danger
        />
      )}
    </div>
  );
}
