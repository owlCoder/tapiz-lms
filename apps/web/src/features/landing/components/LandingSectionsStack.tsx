import {
  CTASection,
  EcosystemSection,
  FAQSection,
  FeaturesSection,
  PricingSection,
} from "./sections";

export function LandingSectionsStack() {
  return (
    <>
      <FeaturesSection />
      <EcosystemSection />
      <PricingSection />
      <FAQSection />
      <CTASection />
    </>
  );
}
