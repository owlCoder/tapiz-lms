import { BentoSection, CTA, FAQ, Features, PricingSection, ProductModulesSection, WhyTapiz } from "./sections";
import { FadeIn } from "./FadeIn";

const SECTIONS = [BentoSection, Features, ProductModulesSection, WhyTapiz, PricingSection, FAQ];

export function LandingSectionsStack() {
  return (
    <>
      {SECTIONS.map((SectionComponent) => (
        <FadeIn key={SectionComponent.name} delay={0}>
          <SectionComponent />
        </FadeIn>
      ))}
      <CTA />
    </>
  );
}
