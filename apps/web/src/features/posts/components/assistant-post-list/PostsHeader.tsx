import { useTranslation } from "react-i18next";
import { Clipboard, Surface } from "@tapizlabs/ui";

interface PostsHeaderProps {
  total: number;
}

export function PostsHeader({ total }: PostsHeaderProps) {
  const { t } = useTranslation("subjects");

  return (
    <Surface padding="md" className="relative overflow-hidden">
      <p className="relative flex items-center gap-2 text-sm text-txt-3">
        <Clipboard size={15} className="text-primary-300" />
        {t("posts.count", { count: total })}
      </p>
    </Surface>
  );
}
