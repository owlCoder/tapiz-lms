import { useTranslation } from "react-i18next";
import * as Icon from "../../../../shared/components/icons";

interface PostFormHeaderProps {
  isEdit: boolean;
}

export function PostFormHeader({ isEdit }: PostFormHeaderProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[rgba(94,231,255,0.15)] bg-[rgba(94,231,255,0.08)]">
        <Icon.FileText size={16} className="text-[var(--color-primary-300)]" />
      </div>
      <div>
        <p className="text-sm font-semibold text-[var(--color-txt-1)]">
          {isEdit ? t("posts.editModalTitle") : t("posts.newModalTitle")}
        </p>
        <p className="text-[10px] uppercase tracking-wide text-[var(--color-txt-4)]">
          {isEdit ? t("posts.saveChanges") : t("posts.createPost")}
        </p>
      </div>
    </div>
  );
}

