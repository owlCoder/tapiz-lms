import { BentoSection, CTA, FAQ, Features, PricingSection, WhyTapiz } from "./sections";
import { FadeIn } from "./FadeIn";

const SECTIONS = [BentoSection, Features, WhyTapiz, PricingSection, FAQ];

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
