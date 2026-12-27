import { lazy, type ComponentType } from "react";

// Only the newest release has slides, and each drawing loads when its slide is shown.
export const illustrationMap: Record<string, ComponentType> = {
  openSource: lazy(() => import("./OpenSourceIllustration").then(m => ({ default: m.OpenSourceIllustration }))),
  dayView: lazy(() => import("./DayViewIllustration").then(m => ({ default: m.DayViewIllustration }))),
  topMenu: lazy(() => import("./TopMenuIllustration").then(m => ({ default: m.TopMenuIllustration }))),
  search: lazy(() => import("./SearchIllustration").then(m => ({ default: m.SearchIllustration }))),
  help: lazy(() => import("./HelpIllustration").then(m => ({ default: m.HelpIllustration }))),
};
