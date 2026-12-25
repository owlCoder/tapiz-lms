import type { ReactNode } from "react";

export interface DashboardHeroMetric {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  tone?: string;
}

/** A shortcut shown on the hero's right side; either a route (`to`) or a callback (`onClick`). */
export interface DashboardHeroAction {
  label: string;
  meta?: string;
  icon: ReactNode;
  to?: string;
  onClick?: () => void;
}

export interface DashboardHeroProps {
  now: Date;
  firstName: string;
  roleLabel: string;
  description?: string;
  /** Glanceable figures for the right side. Ignored when `actions` are given. */
  metrics?: DashboardHeroMetric[];
  /** Shortcuts for the right side; use these instead of metrics when the page already shows KPIs below. */
  actions?: DashboardHeroAction[];
  facultyLogoUrl?: string | null;
  facultyName?: string | null;
  universityName?: string | null;
}
