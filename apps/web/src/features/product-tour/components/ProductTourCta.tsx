import { Mail, UserPlus } from "@tapizlabs/ui";
import { BRAND } from "../../../config/brand";
import { useNamespace } from "../../../i18n/useNamespace";
import { CtaBand, SiteButton } from "../../landing";
import { useAuthTarget } from "../../landing/hooks/useAuthTarget";

export function ProductTourCta() {
  const { t } = useNamespace("productTour");
  const authTarget = useAuthTarget();

  return (
    <CtaBand
      title={t("cta.title")}
      text={t("cta.description")}
      points={t("cta.points", { returnObjects: true }) as string[]}
      actions={(
        <>
          <SiteButton to={authTarget.primaryHref} variant="ink" icon={<UserPlus size={17} />}>{t("cta.primary")}</SiteButton>
          <SiteButton to={`mailto:${BRAND.supportEmail}`} icon={<Mail size={17} />}>{t("cta.secondary")}</SiteButton>
        </>
      )}
    />
  );
}
