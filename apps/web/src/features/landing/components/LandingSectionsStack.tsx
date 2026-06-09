import {
  AnalyticsDrilldownSection,
  AttendanceControlSection,
  AutomationRulesSection,
  ComparisonSection,
  CTA,
  FAQ,
  IntegrationsSection,
  ModulesSection,
  OperationsSection,
  PricingSection,
  ProductSection,
  WorkflowSection,
} from "./sections";

export function LandingSectionsStack() {
  return (
    <>
      <ProductSection />
      <OperationsSection />
      <WorkflowSection />
      <IntegrationsSection />
      <ModulesSection />
      <ComparisonSection />
      <AttendanceControlSection />
      <AnalyticsDrilldownSection />
      <AutomationRulesSection />
      <PricingSection />
      <FAQ />
      <CTA />
    </>
  );
}
