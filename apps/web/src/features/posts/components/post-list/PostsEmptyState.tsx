import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";

interface PostsEmptyStateProps {
  isAssistant: boolean;
}

export function PostsEmptyState({ isAssistant }: PostsEmptyStateProps) {
  const { t } = useTranslation("subjects");
  const emptyMessage = isAssistant ? t("posts.emptyAssistant") : t("posts.emptyStudent");

  return (
    <div className="rounded-2xl border border-dashed border-border/70 bg-ink-100/50 px-6 py-12 text-center">
      <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-300/8 text-primary-300">
        <Icon.FileText size={22} />
      </span>
      <p className="text-sm text-txt-3">{emptyMessage}</p>
    </div>
  );
}

