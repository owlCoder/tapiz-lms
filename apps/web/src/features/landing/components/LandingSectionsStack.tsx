import {
  EcosystemSection,
  FAQSection,
  FeaturesSection,
  PricingSection,
  SuiteSection,
  TrustSection,
} from "./sections";

export function LandingSectionsStack() {
  return (
    <>
      <TrustSection />
      <FeaturesSection />
      <SuiteSection />
      <EcosystemSection />
      <PricingSection />
      <FAQSection />
    </>
  );
}
