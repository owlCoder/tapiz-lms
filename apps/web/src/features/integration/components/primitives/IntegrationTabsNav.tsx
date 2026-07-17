import {
  BarChart,
  CreditCard,
  GitCompare,
  Globe,
  Layers,
  Shield,
  Trophy,
  Users,
  Zap,
} from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { INTEGRATION_SECTION_IDS, type IntegrationSectionId } from "../../models/integrationSections";

const TAB_ICONS: Record<IntegrationSectionId, typeof Layers> = {
  overview: Layers,
  costs: GitCompare,
  savings: BarChart,
  projections: Trophy,
  pilot: Zap,
  pricing: CreditCard,
  security: Shield,
  onboarding: Users,
  ecosystem: Globe,
};

export function IntegrationTabsNav({ activeId, onChange }: { activeId: IntegrationSectionId; onChange: (id: IntegrationSectionId) => void }) {
  const { t } = useNamespace("integration");

  return (
    <div className="lp-integration-tabs-shell">
      <div className="lp-integration-tabs" role="tablist">
        {INTEGRATION_SECTION_IDS.map((id) => {
          const Icon = TAB_ICONS[id];
          const isActive = id === activeId;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`lp-integration-tab ${isActive ? "is-active" : ""}`}
              onClick={() => onChange(id)}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{t(`tabs.${id}`)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
