import { useTranslation } from "react-i18next";

export function ChangelogEmptyState() {
  const { t } = useTranslation("misc");
  return <div className="text-center py-20 text-sm text-txt-4">{t("changelog.empty")}</div>;
}
