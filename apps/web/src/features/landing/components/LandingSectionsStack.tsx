import { BentoSection } from "./sections/BentoSection";
import { CTA } from "./sections/CTA";
import { FAQ } from "./sections/FAQ";
import { Features } from "./sections/Features";
import { PricingSection } from "./sections/PricingSection";
import { WhyTapiz } from "./sections/WhyTapiz";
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
