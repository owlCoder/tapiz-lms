import type { ReactNode } from "react";

export type LandingFeatureItem = {
  label: string;
  title: string;
  body: string;
  accent: string;
};

export type LandingFeatureCard = LandingFeatureItem;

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
