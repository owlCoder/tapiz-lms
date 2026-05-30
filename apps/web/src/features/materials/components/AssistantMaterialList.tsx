import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "../../../shared/components/ui/modals/ConfirmDialog";
import { SkeletonMaterialList } from "../../../shared/components/ui/skeleton/page-skeletons";
import * as Icon from "../../../shared/components/icons";
import { MaterialForm } from "./material-form";
import {
  FolderGroup,
  MaterialsEmptyState,
  MaterialsHeader,
  type AssistantMaterialListProps,
  useAssistantMaterialListManager,
} from "./assistant-material-list";

export function AssistantMaterialList({ subjectId }: AssistantMaterialListProps) {
  const { t } = useTranslation("subjects");
  const manager = useAssistantMaterialListManager({ subjectId });

  return (
    <div className="flex flex-col gap-4">
      <MaterialsHeader
        total={manager.allMaterials.length}
        showNew={manager.showNew}
        onShowNew={() => {
          manager.setShowNew(true);
          manager.setEditingId(null);
        }}
      />

      {manager.showNew && (
        <MaterialForm
          subjectId={subjectId}
          material={null}
          onDone={manager.onCreateDone}
          onCancel={() => manager.setShowNew(false)}
          invalidateKey={manager.invalidateKey}
          folderSuggestions={manager.folderSuggestions}
        />
      )}

      {manager.listPending && <SkeletonMaterialList count={4} />}
      {!manager.isLoading && manager.allMaterials.length === 0 && !manager.showNew && <MaterialsEmptyState />}

      {manager.allMaterials.length > 0 && (
        <div
          className={`flex flex-col gap-3 transition-opacity duration-150 ${
            manager.isLoading || manager.isReordering ? "opacity-60" : "opacity-100"
          }`}
        >
          {manager.sortedFolders.map((folder) => (
            <FolderGroup
              key={folder}
              folder={folder}
              materials={manager.grouped.get(folder) ?? []}
              subjectId={subjectId}
              invalidateKey={manager.invalidateKey}
              folderSuggestions={manager.folderSuggestions}
              editingId={manager.editingId}
              onStartEdit={(id) => {
                manager.setEditingId(id);
                manager.setShowNew(false);
              }}
              onCancelEdit={() => manager.setEditingId(null)}
              onDelete={(id) => manager.setDeleteId(id)}
              onReorder={manager.onReorder}
            />
          ))}
        </div>
      )}

      {manager.deleteId != null && (
        <ConfirmDialog
          title={t("materials.deleteTitle")}
          description={t("materials.deleteDesc")}
          confirmLabel={t("materials.delete")}
          loading={manager.deletePending}
          onConfirm={manager.onDeleteConfirm}
          onCancel={() => manager.setDeleteId(null)}
          icon={<Icon.Trash size={16} />}
          danger
        />
      )}
    </div>
  );
}
