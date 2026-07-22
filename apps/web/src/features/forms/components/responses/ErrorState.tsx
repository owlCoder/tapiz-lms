// Error placeholder shown when responses fail to load.
import * as Icon from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

export function ErrorState() {
  const { t } = useNamespace("forms");

  return (
    <div className="rounded-2xl border border-warn/20 bg-warn/5 px-6 py-12 text-center text-warn">
      <span className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl border border-warn/22 bg-warn/8"><Icon.Info size={21} /></span>
      <p className="text-sm font-semibold">{t("responses.loadError")}</p>
    </div>
  );
}
