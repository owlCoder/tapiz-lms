import { useState } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { DemoFrame } from "./DemoFrame";
import { PRODUCT_TOUR_DEMOS } from "../models/productTourDemos";
import type { ProductTourRoleId } from "../models/productTourRoles";

export function RoleDemoSwitcher({ role }: { role: ProductTourRoleId }) {
  const { t } = useNamespace("productTour");
  const demos = PRODUCT_TOUR_DEMOS[role];
  const [activeId, setActiveId] = useState(demos[0].id);

  const active = demos.find((demo) => demo.id === activeId) ?? demos[0];
  const label = (id: string, suffix: string) => t(`roles.${role}.demos.${id}.${suffix}`);

  return (
    <div className="lp-tour-demo-switcher">
      <div className="lp-tour-demo-nav" role="tablist" aria-label={t("demoLabels.demoNavAria")}>
        {demos.map((demo) => {
          const isActive = demo.id === active.id;
          return (
            <button
              key={demo.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`lp-tour-demo-chip${isActive ? " is-active" : ""}`}
              onClick={() => setActiveId(demo.id)}
            >
              <span className="lp-tour-demo-chip-icon" aria-hidden="true">{demo.icon}</span>
              <span>{label(demo.id, "tab")}</span>
            </button>
          );
        })}
      </div>

      <p className="lp-tour-demo-caption">{label(active.id, "caption")}</p>

      <DemoFrame title={label(active.id, "frameTitle")}>
        <div className="lp-tour-fade" key={active.id}>
          {active.render()}
        </div>
      </DemoFrame>
    </div>
  );
}
