import {
  CTASection,
  EcosystemSection,
  FAQSection,
  FeaturesSection,
  PricingSection,
  TrustSection,
} from "./sections";

export function LandingSectionsStack() {
  return (
    <>
      <TrustSection />
      <FeaturesSection />
      <EcosystemSection />
      <PricingSection />
      <FAQSection />
      <CTASection />
    </>
  );
}
