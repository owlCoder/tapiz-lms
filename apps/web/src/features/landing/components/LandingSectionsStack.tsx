import {
  EcosystemSection,
  FAQSection,
  FeaturesSection,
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
      <FAQSection />
    </>
  );
}
