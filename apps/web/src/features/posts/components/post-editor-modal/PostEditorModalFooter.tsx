import { useTranslation } from "react-i18next";
import { Button } from "../../../../shared/components/ui/forms/Button";
import * as Icon from "../../../../shared/components/icons";

interface PostEditorModalFooterProps {
  isEdit: boolean;
  savePending: boolean;
  onCancel: () => void;
  onSave: () => void;
}

export function PostEditorModalFooter({
  isEdit,
  savePending,
  onCancel,
  onSave,
}: PostEditorModalFooterProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex items-center justify-end gap-2 border-t border-[var(--color-border)] pt-2">
      <Button variant="ghost" size="sm" icon={<Icon.X size={13} />} onClick={onCancel} disabled={savePending}>
        {t("posts.cancel")}
      </Button>
      <Button
        variant="primary"
        size="sm"
        icon={<Icon.Check size={13} />}
        loading={savePending}
        onClick={onSave}
      >
        {isEdit ? t("posts.saveChanges") : t("posts.createPost")}
      </Button>
    </div>
  );
}

