// Error placeholder shown when responses fail to load.
import * as Icon from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

export function ErrorState() {
  const { t } = useNamespace("forms");

  return (
    <div className="card text-center py-12 text-red-400">
      <Icon.Info size={32} className="mx-auto mb-2 opacity-50" />
      <p className="text-sm">{t("responses.loadError")}</p>
    </div>
  );
}

