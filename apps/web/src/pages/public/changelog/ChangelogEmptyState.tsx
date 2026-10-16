import { useTranslation } from "react-i18next";

export function ChangelogEmptyState() {
  const { t } = useTranslation("misc");
  return <div className="ip-empty">{t("changelog.empty")}</div>;
}
