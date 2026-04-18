// Grid of FormCard components with an empty state.
import { useState } from "react";
import { PageHeader } from "../shared/PageHeader";
import { Button } from "../ui/forms/Button";
import { SkeletonCard, SkeletonPageHeader } from "../ui/feedback/Skeleton";
import * as Icon from "../icons";
import { Form } from "../../models/forms/Form";
import { FormCard } from "./FormCard";
import { DeleteFormDialog } from "./DeleteFormDialog";

interface FormListProps {
  forms: Form[];
  loading: boolean;
  onNewForm: () => void;
  onEditForm: (form: Form) => void;
  onViewResponses: (form: Form) => void;
  onToggleActive: (form: Form) => void;
  onDeleteForm: (id: number) => Promise<void>;
}

export function FormList({
  forms,
  loading,
  onNewForm,
  onEditForm,
  onViewResponses,
  onToggleActive,
  onDeleteForm,
}: FormListProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteFormId, setDeleteFormId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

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
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <SkeletonCard key={i} className="py-6" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<Icon.FormIcon size={18} className="text-primary-600 mt-1" />}
        title="Forme"
        subtitle={`${forms.length} ${forms.length === 1 ? "forma" : "formi"} · Kreirajte ankete i prikupljajte odgovore`}
        action={
          <Button variant="primary" icon={<Icon.Plus size={14} />} onClick={onNewForm}>
            Nova forma
          </Button>
        }
      />

      {forms.length === 0 ? (
        <div className="card text-center py-16">
          <div className="mb-3 opacity-30 flex justify-center">
            <Icon.FormIcon size={44} />
          </div>
          <p className="text-sm font-medium">Nema formi</p>
          <p className="text-xs mt-1 mb-4">
            Kreirajte prvu formu da biste počeli da prikupljate odgovore.
          </p>
          <Button variant="primary" icon={<Icon.Plus size={14} />} onClick={onNewForm}>
            Kreiranje forme
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {forms.map((form) => (
            <FormCard
              key={form.id}
              form={form}
              onEdit={() => onEditForm(form)}
              onResponses={() => onViewResponses(form)}
              onToggleActive={() => onToggleActive(form)}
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
    </div>
  );
}
