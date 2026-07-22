import { useTranslation } from "react-i18next";
import { Clipboard, Surface } from "@tapizlabs/ui";

interface PostsHeaderProps {
  total: number;
}

export function PostsHeader({ total }: PostsHeaderProps) {
  const { t } = useTranslation("subjects");

  return (
    <Surface padding="md" className="relative overflow-hidden">
      <Clipboard aria-hidden="true" className="pointer-events-none absolute -bottom-8 -right-6 h-24 w-24 rotate-12 text-primary-300 opacity-[0.05]" />
      <p className="relative flex items-center gap-2 text-sm text-txt-3">
        <Clipboard size={15} className="text-primary-300" />
        {t("posts.count", { count: total })}
      </p>
    </Surface>
  );
}
