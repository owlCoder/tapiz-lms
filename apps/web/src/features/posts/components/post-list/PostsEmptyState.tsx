import { useTranslation } from "react-i18next";
import { EmptyState, FileText, Surface } from "@tapizlabs/ui";

interface PostsEmptyStateProps {
  isAssistant: boolean;
}

export function PostsEmptyState({ isAssistant }: PostsEmptyStateProps) {
  const { t } = useTranslation("subjects");
  const emptyMessage = isAssistant ? t("posts.emptyAssistant") : t("posts.emptyStudent");

  return (
    <Surface padding="none" className="overflow-hidden">
      <EmptyState glyph="messages" icon={<FileText size={22} />} message={emptyMessage} />
    </Surface>
  );
}
