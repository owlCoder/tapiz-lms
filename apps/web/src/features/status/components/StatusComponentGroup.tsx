import { useState } from "react";
import type { TFunction } from "i18next";
import { ChevronDown } from "@tapizlabs/ui";
import { useLanguage } from "../../../shared/hooks/useLanguage";
import type { SystemStatusComponentKey } from "../models/SystemStatus";
import type { StatusView } from "../hooks/useStatusView";
import { statusLocale } from "../models/statusLocale";
import { StatusComponentRow } from "./StatusComponentRow";
import { STATUS_COMPONENT_ICONS } from "./statusIcons";

export function StatusComponentGroup({
  label,
  keys,
  view,
  t,
}: {
  label: string;
  keys: readonly SystemStatusComponentKey[];
  view: StatusView;
  t: TFunction;
}) {
  const { language } = useLanguage();
  const [open, setOpen] = useState(true);
  const up = keys.filter((key) => view.component(key).status === "operational").length;

  return (
    <section className="st-group" aria-label={label}>
      <h2 className="st-group-head">
        <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          <ChevronDown size={16} aria-hidden="true" />
          <span>{label}</span>
          <span className={`st-group-count${up === keys.length ? " is-operational" : ""}`}>{t("status.groupCount", { up, total: keys.length })}</span>
        </button>
      </h2>
      {open && (
        <ul className="st-cards">
          {keys.map((key) => {
            const component = view.component(key);
            return (
              <StatusComponentRow
                key={key}
                icon={STATUS_COMPONENT_ICONS[key]}
                name={t(`status.components.${key}.name`)}
                description={t(`status.components.${key}.description`)}
                impact={t(`status.components.${key}.impact`)}
                component={component}
                statusLabel={t(`status.states.${component.status}`)}
                points={view.history(key)}
                locale={statusLocale(language)}
                t={t}
              />
            );
          })}
        </ul>
      )}
    </section>
  );
}
