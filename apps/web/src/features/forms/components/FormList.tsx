import { useNamespace } from "../../../i18n/useNamespace";
import { useState } from "react";
import { Button, FormIcon, Pagination, Plus, SkeletonCard } from "@tapizlabs/ui";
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
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <SkeletonCard key={i} className="min-h-72 rounded-2xl" />
          ))}
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(forms.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleForms = forms.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="space-y-5">
      {forms.length === 0 ? (
        <div className="relative isolate min-h-90 overflow-hidden rounded-2xl border border-dashed border-border/70 bg-ink-200 shadow-sm">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden text-primary-300">
            <FormIcon className="absolute -bottom-14 -left-10 h-44 w-44 -rotate-12 opacity-[0.06]" />
            <FormIcon className="absolute -right-10 -top-12 h-40 w-40 rotate-12 opacity-[0.075]" />
          </div>
          <div className="relative z-10 flex min-h-90 flex-col items-center justify-center px-6 py-12 text-center">
            <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/10 text-primary-300 shadow-sm">
              <FormIcon size={27} />
            </span>
            <p className="text-lg font-semibold text-txt-1">{t("empty")}</p>
            <p className="mb-6 mt-2 max-w-md text-sm leading-relaxed text-txt-3">{t("emptyHint")}</p>
            <Button variant="primary" icon={<Plus size={14} />} onClick={onNewForm}>
              {t("createForm")}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
