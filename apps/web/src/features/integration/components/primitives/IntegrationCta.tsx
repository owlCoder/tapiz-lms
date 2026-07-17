import { LandingButton } from "../../../landing/components/primitives/LandingButton";

export function IntegrationCta({ title, description, buttonLabel, href }: { title: string; description: string; buttonLabel: string; href: string }) {
  return (
    <div className="lp-integration-cta">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <LandingButton href={href}>{buttonLabel}</LandingButton>
    </div>
  );
}
