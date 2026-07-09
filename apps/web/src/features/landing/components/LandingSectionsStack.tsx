import {
  CTASection,
  EcosystemSection,
  FAQSection,
  FeaturesSection,
  TrustSection,
} from "./sections";

export function LandingSectionsStack() {
  return (
    <>
      <TrustSection />
      <FeaturesSection />
      <EcosystemSection />
      <FAQSection />
      <CTASection />
    </>
  );
}
