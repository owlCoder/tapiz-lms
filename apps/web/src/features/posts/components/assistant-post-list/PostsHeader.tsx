import { useTranslation } from "react-i18next";
import { Button } from "../../../../shared/components/ui/forms/Button";
import * as Icon from "../../../../shared/components/icons";

interface PostsHeaderProps {
  total: number;
  showNew: boolean;
  onShowNew: () => void;
}

export function PostsHeader({ total, showNew, onShowNew }: PostsHeaderProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex items-center justify-between">
      <p className="mt-0.5 text-xs text-[var(--color-txt-4)]">
        {t("posts.count", { count: total })}
      </p>
      {!showNew && (
        <Button variant="primary" icon={<Icon.Plus size={15} />} onClick={onShowNew}>
          {t("posts.new")}
        </Button>
      )}
    </div>
  );
}
