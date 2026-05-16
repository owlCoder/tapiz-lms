// Grid of FormCard components with an empty state.
import { useState } from "react";
import { Button } from "../../../shared/components/ui/forms/Button";
import { Form } from "../models/Form";
import { FormCard } from "./FormCard";
import { DeleteFormDialog } from "./DeleteFormDialog";
import { FormIcon, Plus } from "../../../shared/components/icons";
import { SkeletonCard } from "../../../shared/components/ui/skeleton/CardSkeletons";
import { SkeletonPageHeader } from "../../../shared/components/ui/skeleton/PageSkeletons";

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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
        <div className="card text-center py-16">
          <div className="mb-3 opacity-30 flex justify-center">
            <FormIcon size={44} />
          </div>
          <p className="text-sm font-medium">Nema formi</p>
          <p className="text-xs mt-1 mb-4">
            Kreirajte prvu formu da biste poceli da prikupljate odgovore.
          </p>
          <Button variant="primary" icon={<Plus size={14} />} onClick={onNewForm}>
            Kreiranje forme
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {forms.map((form) => (
            <FormCard
              key={form.id}
              form={form}
              isOwner={form.assistantId === currentUserId}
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