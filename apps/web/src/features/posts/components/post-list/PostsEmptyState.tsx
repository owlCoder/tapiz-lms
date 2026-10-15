import { useTranslation } from "react-i18next";
import { EmptyState, FileText, Surface } from "@tapizlabs/ui";

interface PostsEmptyStateProps {
  isAssistant: boolean;
}

export function PostsEmptyState({ isAssistant }: PostsEmptyStateProps) {
  const { t } = useTranslation("subjects");
  return (
    <Surface padding="none" className="overflow-hidden">
      {isAssistant ? (
        <EmptyState
          glyph="messages"
          icon={<FileText size={22} />}
          title={t("posts.emptyAssistantTitle")}
          description={t("posts.emptyAssistantBody")}
          size="large"
          surface={false}
        />
      ) : (
        <EmptyState glyph="messages" icon={<FileText size={22} />} message={t("posts.emptyStudent")} surface={false} />
      )}
    </Surface>
  );
}
