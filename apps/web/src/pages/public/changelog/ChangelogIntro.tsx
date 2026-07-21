import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useTranslation } from "react-i18next";
import { History } from "@tapizlabs/ui";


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

