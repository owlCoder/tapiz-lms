import { useTranslation } from "react-i18next";
import * as Icon from "../../../../shared/components/icons";

interface PostsEmptyStateProps {
  isAssistant: boolean;
}

export function PostsEmptyState({ isAssistant }: PostsEmptyStateProps) {
  const { t } = useTranslation("subjects");
  const emptyMessage = isAssistant ? t("posts.emptyAssistant") : t("posts.emptyStudent");

  return (
    <div className="border border-dashed border-[var(--color-border-hi)] py-10 text-center">
      <Icon.FileText size={28} className="mx-auto mb-2 text-[var(--color-txt-4)]" />
      <p className="text-sm text-[var(--color-txt-3)]">{emptyMessage}</p>
    </div>
  );
}

