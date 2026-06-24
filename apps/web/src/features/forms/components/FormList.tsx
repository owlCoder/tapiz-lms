import { useNamespace } from "../../../i18n/useNamespace";
import { useState } from "react";
import { Button, FormIcon, Plus, SkeletonCard, SkeletonPageHeader } from "@tapizlabs/ui";
import { Form } from "../models/Form";
import { FormCard } from "./FormCard";
import { DeleteFormDialog } from "./DeleteFormDialog";
import { FormShareDialog } from "./FormShareDialog";

interface FormListProps {
  forms: Form[];
  loading: boolean;
  currentUserId: number;
  onNewForm: () => void;
  onEditForm: (form: Form) => void;
  onViewResponses: (form: Form) => void;
  onToggleActive: (form: Form) => void;
  onDeleteForm: (id: number) => Promise<void>;
}

export function FormList({
  forms,
  loading,
  currentUserId,
  onNewForm,
  onEditForm,
  onViewResponses,
  onToggleActive,
  onDeleteForm,
}: FormListProps) {
  const { t } = useNamespace("forms");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteFormId, setDeleteFormId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [shareForm, setShareForm] = useState<Form | null>(null);

  const handleDelete = async () => {
    if (!deleteFormId) return;
    setDeleting(true);
    await onDeleteForm(deleteFormId);
    setDeleting(false);
    setDeleteDialogOpen(false);
    setDeleteFormId(null);
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <SkeletonPageHeader />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <SkeletonCard key={i} className="py-6" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {forms.length === 0 ? (
        <div className="card py-16 text-center">
          <div className="mb-3 flex justify-center opacity-30">
            <FormIcon size={44} />
          </div>
          <p className="text-sm font-medium">{t("empty")}</p>
          <p className="mb-4 mt-1 text-xs">{t("emptyHint")}</p>
          <Button variant="primary" icon={<Plus size={14} />} onClick={onNewForm}>
            {t("createForm")}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {forms.map((form) => (
            <FormCard
              key={form.id}
              form={form}
              isOwner={form.permission === "owner"}
              canEdit={form.permission !== "view"}
              canToggleActive={form.permission !== "view"}
              onEdit={() => onEditForm(form)}
              onResponses={() => onViewResponses(form)}
              onToggleActive={() => onToggleActive(form)}
              onShare={() => setShareForm(form)}
              onDelete={() => {
                setDeleteFormId(form.id);
                setDeleteDialogOpen(true);
              }}
            />
          ))}
        </div>
      )}
      <DeleteFormDialog
        open={deleteDialogOpen}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          setDeleteDialogOpen(false);
          setDeleteFormId(null);
        }}
      />
      {shareForm && (
        <FormShareDialog
          open={shareForm !== null}
          formId={shareForm.id}
          subjectId={shareForm.subjectId}
          ownerAssistantId={currentUserId}
          onClose={() => setShareForm(null)}
        />
      )}
    </div>
  );
}
