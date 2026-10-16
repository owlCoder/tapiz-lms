import type { ReactNode } from "react";

/** One block of a dashboard. `render` may return null when the block has nothing to show yet. */
export interface DashboardSectionDef {
  id: string;
  title: string;
  /** Always shown (it drives the rest of the page); it can still be moved. */
  required?: boolean;
  render: () => ReactNode;
}

/** A shortcut the user can put on the dashboard: a page (`to`) or an action (`onClick`). */
export interface DashboardShortcut {
  id: string;
  label: string;
  meta?: string;
  icon: ReactNode;
  to?: string;
  onClick?: () => void;
}
