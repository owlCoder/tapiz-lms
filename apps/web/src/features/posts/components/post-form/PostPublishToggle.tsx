import { useTranslation } from "react-i18next";
import { Switch } from "@tapizlabs/ui";

interface PostPublishToggleProps {
  isPublished: boolean;
  onToggle: () => void;
}

export function PostPublishToggle({ isPublished, onToggle }: PostPublishToggleProps) {
  const { t } = useTranslation("subjects");

  return (
    <Switch
      checked={isPublished}
      onChange={onToggle}
      label={isPublished ? t("posts.visibleToStudents") : t("posts.draftNotVisible")}
    />
  );
}
