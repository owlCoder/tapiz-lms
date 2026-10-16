import type { TFunction } from "i18next";
import type { SystemStatusComponentKey } from "../models/SystemStatus";
import type { StatusView } from "../hooks/useStatusView";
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
  return (
    <section className="st-group" aria-label={label}>
      <h3 className="st-group-label">{label}</h3>
      <ul className="st-group-list">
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
            />
          );
        })}
      </ul>
    </section>
  );
}
