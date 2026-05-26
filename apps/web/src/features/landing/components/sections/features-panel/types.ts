import type { ReactNode } from "react";

export type LandingFeatureCard = {
  label: string;
  title: string;
  body: string;
  accent: string;
};

export type LandingFeatureTab = {
  id: string;
  accent: string;
  icon: ReactNode;
  mockup: ReactNode;
  label: string;
  headline: string;
  sub: string;
  features: LandingFeatureCard[];
};
