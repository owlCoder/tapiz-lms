import type { IntegrationSectionId } from "../models/integrationSections";
import {
  CostsSection,
  OnboardingSection,
  OverviewSection,
  PilotSection,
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
  security: SecuritySection,
  onboarding: OnboardingSection,
};

export function IntegrationSectionsSwitcher({ activeId }: { activeId: IntegrationSectionId }) {
  const SectionComponent = SECTION_COMPONENTS[activeId];
  return <SectionComponent />;
}
