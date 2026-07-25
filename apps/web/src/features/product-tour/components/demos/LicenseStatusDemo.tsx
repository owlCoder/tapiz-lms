import { useState } from "react";
import { SegmentedTabs, Surface } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { buildMockInstitutions } from "../../models/mockInstitutions";

export function LicenseStatusDemo() {
  const { t } = useNamespace("productTour");
  const [institutions] = useState(() => buildMockInstitutions(t));
  const [activeId, setActiveId] = useState(institutions[0].id);

  const active = institutions.find((inst) => inst.id === activeId) ?? institutions[0];
  const seatsPct = Math.round((active.seatsUsed / active.seatsTotal) * 100);
  const isNearRenewal = active.renewsInDays <= 30;

  return (
    <div className="lp-tour-license">
      <SegmentedTabs
        items={institutions.map((inst) => ({ id: inst.id, label: inst.name }))}
        activeId={activeId}
        onChange={setActiveId}
      />

      <Surface radius="lg" padding="lg" className="lp-tour-license-card">
        <div className="lp-tour-license-head">
          <span className="lp-tour-license-plan">{active.plan}</span>
          {isNearRenewal && <span className="lp-tour-license-warn">{t("roles.admin.demo.renewalSoon")}</span>}
        </div>

        <div className="lp-tour-license-seats">
          <div className="lp-tour-license-seats-row">
            <span>{t("roles.admin.demo.seatsUsed", { used: active.seatsUsed, total: active.seatsTotal })}</span>
            <span>{seatsPct}%</span>
          </div>
          <span className="lp-tour-progress-track" aria-hidden="true">
            <span className="lp-tour-progress-fill" style={{ width: `${seatsPct}%` }} />
          </span>
        </div>

        <p className="lp-tour-license-renews">
          {active.renewsInDays > 0
            ? t("roles.admin.demo.renewsIn", { days: active.renewsInDays })
            : t("roles.admin.demo.renewsToday")}
        </p>
      </Surface>
    </div>
  );
}
