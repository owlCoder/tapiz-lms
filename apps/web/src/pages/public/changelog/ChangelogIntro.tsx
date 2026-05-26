import { useTranslation } from "react-i18next";
import { History } from "../../../shared/components/icons";
import { PageHeader } from "../../../shared/components/shared/PageHeader";

export function ChangelogIntro() {
  const { t } = useTranslation("misc");

  return (
    <>
      <PageHeader
        icon={<History size={18} />}
        title={t("changelog.title")}
        subtitle={t("changelog.label")}
        className="mb-3"
      />
      <p className="text-sm mb-12 text-txt-3">{t("changelog.subtitle")}</p>
    </>
  );
}
