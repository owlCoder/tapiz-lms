import { Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { ACCENTS, useAccent } from "../../hooks/useAccent";
import "./accent-swatches.css";

/** The accent colour, picked from its swatches. It applies the moment it is picked. */
export function AccentSwatches() {
  const { t } = useNamespace("common");
  const { accent, setAccent } = useAccent();

  return (
    <div role="radiogroup" aria-label={t("accent.label")} className="accent-swatches">
      {ACCENTS.map((id) => (
        <button key={id} type="button" role="radio" aria-checked={accent === id} aria-label={t(`accent.${id}`)} title={t(`accent.${id}`)} data-swatch={id} onClick={() => setAccent(id)}>
          <Check size={12} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
