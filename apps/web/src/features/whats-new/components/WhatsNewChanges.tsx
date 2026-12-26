import { useTranslation } from "react-i18next";
import { CheckCircle, Wrench, Zap } from "@tapizlabs/ui";
import type { Release } from "../../../pages/public/changelog/types";

const ICONS = { new: Zap, improved: CheckCircle, fix: Wrench };

/** One card per change, marked by its kind. */
export function WhatsNewChanges({ changes }: { changes: Release["changes"] }) {
  const { t } = useTranslation(["misc", "changelog"]);

  return (
    <ul className="whatsnew-changes">
      {changes.map((change) => {
        const Icon = ICONS[change.type];
        return (
          <li key={change.key} className={`is-${change.type}`}>
            <span aria-hidden="true"><Icon size={18} /></span>
            <div>
              <strong>{t(`misc:changelog.badges.${change.type}`, { defaultValue: change.type })}</strong>
              <p>{t(`changelog:${change.key}`, { defaultValue: change.key })}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
