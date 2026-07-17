import type { IntegrationSectionId } from "../models/integrationSections";
import {
  CostsSection,
  EcosystemSection,
  OnboardingSection,
  OverviewSection,
  PilotSection,
  PricingSection,
  ProjectionsSection,
  SavingsSection,
  SecuritySection,
} from "./sections";

const SECTION_COMPONENTS: Record<IntegrationSectionId, React.ComponentType> = {
  overview: OverviewSection,
  costs: CostsSection,
  savings: SavingsSection,
  projections: ProjectionsSection,
  pilot: PilotSection,
  pricing: PricingSection,
  security: SecuritySection,
  onboarding: OnboardingSection,
  ecosystem: EcosystemSection,
};

export function IntegrationSectionsSwitcher({ activeId }: { activeId: IntegrationSectionId }) {
  const SectionComponent = SECTION_COMPONENTS[activeId];
  return <SectionComponent />;
}
