import { useState } from "react";
import { Button, EmptyState, FormIcon, Plus, StatusBadge } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { ListDetail } from "../../../shared/components/ui/ListDetail";
import { SelectList } from "../../../shared/components/ui/SelectList";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import type { Form } from "../models/Form";
import { DeleteFormDialog } from "./DeleteFormDialog";
import { FormDetail } from "./FormDetail";
import { FormShareDialog } from "./FormShareDialog";

interface FormWorkspaceProps {
  forms: Form[];
  loading: boolean;
  currentUserId: number;
  onNewForm: () => void;
  onEditForm: (form: Form) => void;
  onToggleActive: (form: Form) => void;
  onDeleteForm: (id: number) => Promise<void>;
}

export function FormWorkspace({ forms, loading, currentUserId, onNewForm, onEditForm, onToggleActive, onDeleteForm }: FormWorkspaceProps) {
  const { t } = useNamespace("forms");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [deleteFormId, setDeleteFormId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [shareForm, setShareForm] = useState<Form | null>(null);
  // On a wide screen the first form is open from the start.
  const shown = forms.find((form) => form.id === selectedId) ?? forms[0] ?? null;

  const handleDelete = async () => {
    if (deleteFormId === null) return;
    setDeleting(true);
    await onDeleteForm(deleteFormId);
    setDeleting(false);
    setDeleteFormId(null);
    setSelectedId(null);
  };

  if (loading) return <PageLoadingState />;

  return (
    <>
      {!shown ? (
        <EmptyState
          size="large"
          icon={<FormIcon />}
          title={t("empty")}
          description={t("emptyHint")}
          action={<Button variant="primary" icon={<Plus size={14} />} onClick={onNewForm}>{t("createForm")}</Button>}
        />
      ) : (
        <ListDetail
          chosen={selectedId !== null}
          list={(
            <SelectList
              items={forms.map((form) => ({
                id: form.id,
                title: form.title,
                meta: t("card.responses", { count: form.responses ?? 0 }),
                badge: form.isActive ? undefined : <StatusBadge variant="inactive" label={t("card.inactive")} />,
              }))}
              selectedId={shown.id}
              onSelect={setSelectedId}
              search={{ placeholder: t("page.search"), noMatches: t("page.noMatches") }}
            />
          )}
          detail={(
            <FormDetail
              key={shown.id}
              form={shown}
              onBack={() => setSelectedId(null)}
              onEdit={() => onEditForm(shown)}
              onShare={() => setShareForm(shown)}
              onToggleActive={() => onToggleActive(shown)}
              onDelete={() => setDeleteFormId(shown.id)}
            />
          )}
        />
      )}
      <DeleteFormDialog open={deleteFormId !== null} loading={deleting} onConfirm={handleDelete} onCancel={() => setDeleteFormId(null)} />
      {shareForm && (
        <FormShareDialog formId={shareForm.id} subjectId={shareForm.subjectId} ownerAssistantId={currentUserId} onClose={() => setShareForm(null)} />
      )}
    </>
  );
}
