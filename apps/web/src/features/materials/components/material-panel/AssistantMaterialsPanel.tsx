import { useState } from "react";
import { Button, ConfirmDialog, EmptyState, Layers, Plus, Trash } from "@stative/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { FileStorageNotice } from "../../../../shared/components/shared/FileStorageNotice";
import { ListDetail } from "../../../../shared/components/ui/ListDetail";
import { ScreenTitle } from "../../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { SubjectStorageUsageBar } from "../../../subjects";
import { DownloadArchiveButton } from "../DownloadArchiveButton";
import { MaterialFormDialog } from "../material-form";
import { MaterialPublicLinkDialog } from "../MaterialPublicLinkDialog";
import { MaterialDetail } from "./MaterialDetail";
import { MaterialList } from "./MaterialList";
import { useMaterialPanel } from "./useMaterialPanel";

interface AssistantMaterialsPanelProps {
  subjectId: number;
  subjectName: string;
}

/** The materials of one subject: the list on the left, the selected one on the right. */
export function AssistantMaterialsPanel({ subjectId, subjectName }: AssistantMaterialsPanelProps) {
  const { t } = useNamespace("subjects");
  const panel = useMaterialPanel(subjectId);
  const [sharingId, setSharingId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const count = panel.materials.length;
  // On a wide screen something is always open; a phone shows the list until a material is chosen.
  const chosen = panel.materials.find((material) => material.id === selectedId) ?? null;
  const selected = chosen ?? panel.grouped.get(panel.folders[0] ?? "")?.[0] ?? null;
  const siblings = selected ? panel.grouped.get(selected.folder ?? "") ?? [] : [];
  const position = selected ? siblings.findIndex((material) => material.id === selected.id) : -1;
  const move = (direction: -1 | 1) => {
    const ids = siblings.map((material) => material.id);
    [ids[position], ids[position + direction]] = [ids[position + direction]!, ids[position]!];
    panel.reorder.mutate(ids);
  };
  const add = <Button variant="primary" icon={<Plus size={16} />} onClick={panel.openNew}>{t("materials.new")}</Button>;

  return (
    <>
      <ScreenTitle
        title={t("materialsPage.title")}
        subtitle={panel.isLoading ? subjectName : `${subjectName} · ${t("materials.item", { count })}`}
      >
        {count > 0 && <DownloadArchiveButton subjectId={subjectId} />}
        {add}
      </ScreenTitle>

      <FileStorageNotice />

      {panel.isLoading ? (
        <PageLoadingState />
      ) : count === 0 ? (
        <EmptyState size="large" icon={<Layers />} title={t("materials.emptyTitle")} description={t("materials.emptyBody")} action={add} />
      ) : (
        <ListDetail
          chosen={chosen !== null}
          list={<MaterialList folders={panel.folders} grouped={panel.grouped} selectedId={selected?.id ?? null} onSelect={setSelectedId} />}
          detail={selected && (
            <MaterialDetail
              key={selected.id}
              material={selected}
              opening={panel.openingId === selected.id}
              onBack={() => setSelectedId(null)}
              onEdit={() => void panel.openEditor(selected.id)}
              onShare={() => setSharingId(selected.id)}
              onDelete={() => setDeleteId(selected.id)}
              onMoveUp={position > 0 ? () => move(-1) : undefined}
              onMoveDown={position >= 0 && position < siblings.length - 1 ? () => move(1) : undefined}
            />
          )}
        />
      )}

      <SubjectStorageUsageBar subjectId={subjectId} />

      {panel.editing !== null && (
        <MaterialFormDialog
          subjectId={subjectId}
          material={panel.editing === "new" ? null : panel.editing}
          onDone={panel.saved}
          onCancel={panel.closeEditor}
          invalidateKey={panel.listKey}
          folderSuggestions={panel.folders.filter(Boolean)}
        />
      )}

      {sharingId !== null && <MaterialPublicLinkDialog materialId={sharingId} onClose={() => setSharingId(null)} />}

      {deleteId !== null && (
        <ConfirmDialog
          title={t("materials.deleteTitle")}
          description={t("materials.deleteDesc")}
          confirmLabel={t("materials.delete")}
          danger
          icon={<Trash size={16} />}
          loading={panel.remove.isPending}
          onConfirm={() => panel.remove.mutate(deleteId, { onSuccess: () => setDeleteId(null) })}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </>
  );
}
