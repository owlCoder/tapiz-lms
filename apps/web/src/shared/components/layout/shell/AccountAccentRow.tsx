import { Palette } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { AccentSwatches } from "../../ui/AccentSwatches";

/** The accent colour, changed in place under the theme. */
export function AccountAccentRow() {
  const { t } = useNamespace("common");

  return (
    <div className="app-account-row">
      <span className="app-nav-icon" aria-hidden="true"><Palette size={16} /></span>
      <span className="truncate">{t("accent.label")}</span>
      <span className="app-account-end"><AccentSwatches /></span>
    </div>
  );
}
