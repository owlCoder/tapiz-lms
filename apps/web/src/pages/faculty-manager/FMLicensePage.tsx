import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { InfoBanner } from "../../features/admin";
import { LicenseKeyPanel } from "../../features/license/components/LicenseKeyPanel";
import { LicenseIcon } from "../../features/license/components/LicenseIcon";

export default function FMLicensePage() {
  const { t } = useTranslation("admin");

  return (
      <div className="space-y-5">
        <PageHeader
          icon={<LicenseIcon size={18} />}
          title={t("fm.license.title")}
          subtitle={t("fm.license.subtitle")}
          aside={<InfoBanner text={t("fm.license.info")} />}
        />
        <LicenseKeyPanel />
      </div>
  );
}
