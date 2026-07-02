import {
  ComparisonSection,
  CTA,
  FAQ,
  ModulesSection,
  OperationsSection,
  ProductSection,
  WorkflowSection,
} from "./sections";

export function LandingSectionsStack() {
  return (
    <>
      <OperationsSection />
      <ProductSection />
      <WorkflowSection />
      <ModulesSection />
      <ComparisonSection />
      {/* <PricingSection /> */}
      <FAQ />
      <CTA />
    </>
  );
}
