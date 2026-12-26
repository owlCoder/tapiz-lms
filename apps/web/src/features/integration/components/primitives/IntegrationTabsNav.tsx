import {
  BarChart,
  CreditCard,
  GitCompare,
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
};

export function IntegrationTabsNav({ activeId, onChange }: { activeId: IntegrationSectionId; onChange: (id: IntegrationSectionId) => void }) {
  const { t } = useNamespace("integration");

  return (
    <div className="int-nav" role="tablist">
      {INTEGRATION_SECTION_IDS.map((id) => {
        const Icon = TAB_ICONS[id];
        const isActive = id === activeId;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={isActive ? "is-active" : ""}
            onClick={() => onChange(id)}
          >
            <Icon size={17} aria-hidden="true" />
            <span>{t(`tabs.${id}`)}</span>
          </button>
        );
      })}
    </div>
  );
}
