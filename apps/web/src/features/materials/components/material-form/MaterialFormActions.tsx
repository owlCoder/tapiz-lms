import { useTranslation } from "react-i18next";
import * as Icon from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";

interface MaterialFormActionsProps {
  isEdit: boolean;
  savePending: boolean;
  onSave: () => void;
  onCancel: () => void;
}

export function MaterialFormActions({ isEdit, savePending, onSave, onCancel }: MaterialFormActionsProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex items-center gap-2 border-t border-[var(--color-border)] pt-3">
      <Button
        variant="primary"
        size="sm"
        icon={<Icon.Check size={13} />}
        loading={savePending}
        onClick={onSave}
      >
        {isEdit ? t("materials.saveChanges") : t("materials.createMaterial")}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        icon={<Icon.X size={13} />}
        onClick={onCancel}
        disabled={savePending}
      >
        {t("posts.cancel")}
      </Button>
    </div>
  );
}

