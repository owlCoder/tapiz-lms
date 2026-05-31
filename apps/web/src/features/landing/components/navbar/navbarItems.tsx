import { CreditCard, HelpCircle, NavAnalytics, NavQrAttendance, NavScoresheet, NavSecurity } from "../../../../shared/components/icons";
import type { NavbarItem, NavbarTranslationFn } from "./types";

const PRODUCT_ICONS = [<NavQrAttendance />, <NavScoresheet />, <NavAnalytics />, <NavSecurity />];

export function createProductItems(t: NavbarTranslationFn): NavbarItem[] {
  return [
    { icon: PRODUCT_ICONS[0], label: t("navbar.features.qrAttendance"), desc: t("navbar.features.qrAttendanceDesc"), href: "#features" },
    { icon: PRODUCT_ICONS[1], label: t("navbar.features.scoresheets"), desc: t("navbar.features.scoresheetsDesc"), href: "#features" },
    { icon: PRODUCT_ICONS[2], label: t("navbar.features.analytics"), desc: t("navbar.features.analyticsDesc"), href: "#features" },
    { icon: PRODUCT_ICONS[3], label: t("navbar.features.security"), desc: t("navbar.features.securityDesc"), href: "#features" },
  ];
}

export function createNavigationItems(t: NavbarTranslationFn): NavbarItem[] {
  return [
    { label: t("navbar.pricing"), href: "#pricing", icon: <CreditCard /> },
    { label: t("navbar.faq"), href: "#faq", icon: <HelpCircle /> },
    { label: t("navbar.docs"), href: "https://owlcoder.github.io/tapiz-docs/", icon: <HelpCircle />, external: true },
  ];
}
