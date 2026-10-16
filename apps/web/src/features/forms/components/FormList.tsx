import { useNamespace } from "../../../i18n/useNamespace";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useState } from "react";
import { Button, Pagination, Plus } from "@tapizlabs/ui";
import { Form } from "../models/Form";
import { FormCard } from "./FormCard";
import { DeleteFormDialog } from "./DeleteFormDialog";
import { FormShareDialog } from "./FormShareDialog";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";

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
  const PAGE_SIZE = 6;
  const { t } = useNamespace("forms");
  const [page, setPage] = useState(1);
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
      <PageLoadingState />
    );
  }

  const totalPages = Math.max(1, Math.ceil(forms.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleForms = forms.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="space-y-5">
      {forms.length === 0 ? (
        <TableEmptyState
          glyph="forms"
          message={t("empty")}
          description={t("emptyHint")}
          action={(
            <Button variant="primary" icon={<Plus size={14} />} onClick={onNewForm}>
              {t("createForm")}
            </Button>
          )}
        />
      ) : (
        <>
          <div className="tapiz-stagger grid grid-cols-1 gap-4 md:grid-cols-2">
            {visibleForms.map((form) => (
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
          {totalPages > 1 ? (
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              totalItems={forms.length}
              pageSize={PAGE_SIZE}
              onChange={setPage}
            />
          ) : null}
        </>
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
