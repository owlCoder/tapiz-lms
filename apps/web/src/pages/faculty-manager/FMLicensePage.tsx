import { useTranslation } from "react-i18next";
import { PageHeader } from "@tapizlabs/ui";
import { InfoBanner } from "../../features/admin";
import Layout from "../../shared/components/layout/UILayout";
import { LicenseKeyPanel } from "../../features/license/components/LicenseKeyPanel";
import { LicenseIcon } from "../../features/license/components/LicenseIcon";

export default function FMLicensePage() {
  const { t } = useTranslation("admin");

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<LicenseIcon size={18} />}
          title={t("fm.license.title")}
          subtitle={t("fm.license.subtitle")}
        />
        <InfoBanner text={t("fm.license.info")} />
        <LicenseKeyPanel />
      </div>
    </Layout>
  );
}
