// Confirmation dialog for permanently deleting a form.
import { ConfirmDialog } from "../../../shared/components/ui/modals/ConfirmDialog";
import * as Icon from "../../../shared/components/icons";

interface DeleteFormDialogProps {
  open: boolean;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteFormDialog({ open, loading, onConfirm, onCancel }: DeleteFormDialogProps) {
  if (!open) return null;

  return (
    <ConfirmDialog
      title="Brisanje forme"
      description={
        <>
          Da li ste sigurni da želite da obrišete formu?
          <br />
          Ova akcija je nepovratna.
        </>
      }
      confirmLabel="Brisanje"
      cancelLabel="Odustani"
      loading={loading}
      onConfirm={onConfirm}
      onCancel={onCancel}
      icon={<Icon.Trash size={20} />}
      danger
    />
  );
}
