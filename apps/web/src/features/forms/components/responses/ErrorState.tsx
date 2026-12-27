// Shown when responses fail to load.
import { EmptyState, Info } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

export function ErrorState() {
  const { t } = useNamespace("forms");
  return <EmptyState size="compact" surface={false} icon={<Info size={20} />} title={t("responses.loadError")} />;
}
