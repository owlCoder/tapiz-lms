export const INTEGRATION_SECTION_IDS = [
  "overview",
  "costs",
  "savings",
  "projections",
  "pilot",
  "pricing",
  "security",
  "onboarding",
  "ecosystem",
] as const;

export type IntegrationSectionId = (typeof INTEGRATION_SECTION_IDS)[number];

export function isIntegrationSectionId(value: string): value is IntegrationSectionId {
  return (INTEGRATION_SECTION_IDS as readonly string[]).includes(value);
}
