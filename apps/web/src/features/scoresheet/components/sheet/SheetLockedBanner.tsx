import { InfoBanner } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

export function SheetLockedBanner() {
  const { t } = useNamespace("scoresheet");
  return <InfoBanner text={t("lockedBanner")} variant="lock" />;
}

