import type { TFunction } from "i18next";
import { TAB_META } from "./tabMeta";
import type { LandingFeatureTab } from "./types";

export function createFeatureTabs(t: TFunction<"landing">): LandingFeatureTab[] {
  return [
    {
      ...TAB_META[0],
      label: t("features.tabs.assistants"),
      headline: t("features.assistants.headline"),
      sub: t("features.assistants.description"),
      features: [
        { label: t("features.assistants.qr.label"), title: t("features.assistants.qr.title"), body: t("features.assistants.qr.body"), accent: "var(--color-primary-400)" },
        { label: t("features.assistants.scores.label"), title: t("features.assistants.scores.title"), body: t("features.assistants.scores.body"), accent: "var(--color-warn)" },
        { label: t("features.assistants.analytics.label"), title: t("features.assistants.analytics.title"), body: t("features.assistants.analytics.body"), accent: "var(--color-good)" },
        { label: t("features.assistants.calendar.label"), title: t("features.assistants.calendar.title"), body: t("features.assistants.calendar.body"), accent: "var(--color-primary-700)" },
      ],
    },
    {
      ...TAB_META[1],
      label: t("features.tabs.students"),
      headline: t("features.students.headline"),
      sub: t("features.students.description"),
      features: [
        { label: t("features.students.qr.label"), title: t("features.students.qr.title"), body: t("features.students.qr.body"), accent: "var(--color-primary-400)" },
        { label: t("features.students.results.label"), title: t("features.students.results.title"), body: t("features.students.results.body"), accent: "var(--color-good)" },
        { label: t("features.students.calendar.label"), title: t("features.students.calendar.title"), body: t("features.students.calendar.body"), accent: "var(--color-primary-700)" },
        { label: t("features.students.notif.label"), title: t("features.students.notif.title"), body: t("features.students.notif.body"), accent: "var(--color-warn)" },
      ],
    },
    {
      ...TAB_META[2],
      label: t("features.tabs.security"),
      headline: t("features.security.headline"),
      sub: t("features.security.description"),
      features: [
        { label: t("features.security.twofa.label"), title: t("features.security.twofa.title"), body: t("features.security.twofa.body"), accent: "var(--color-primary-700)" },
        { label: t("features.security.qr.label"), title: t("features.security.qr.title"), body: t("features.security.qr.body"), accent: "var(--color-primary-400)" },
        { label: t("features.security.audit.label"), title: t("features.security.audit.title"), body: t("features.security.audit.body"), accent: "var(--color-good)" },
        { label: t("features.security.privacy.label"), title: t("features.security.privacy.title"), body: t("features.security.privacy.body"), accent: "var(--color-warn)" },
      ],
    },
  ];
}
