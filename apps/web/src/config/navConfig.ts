import type { TFunction } from "i18next";
import type { NavEntry } from "../types/NavItem";
import { Icons, SectionIcons } from "../shared/components/icons/LayoutIcons";

export function getStudentNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.overview"), to: "/dashboard", icon: Icons.home } },
    {
      kind: "group",
      group: {
        key: "nastava", label: t("nav.teaching"), icon: SectionIcons.nastavaS,
        items: [
          { label: t("nav.calendar"),  to: "/dashboard/calendar", icon: Icons.calendarAlt },
          { label: t("nav.myPoints"), to: "/dashboard/grades",   icon: Icons.grades },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "evidencija", label: t("nav.attendance"), icon: SectionIcons.evidencijaS,
        items: [
          { label: t("nav.scanQr"), to: "/dashboard/scan", icon: Icons.scan },
        ],
      },
    },
  ];
}

export function getSuperAdminNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.home"),         to: "/super-admin",              icon: Icons.home } },
    { kind: "item", item: { label: t("nav.universities"), to: "/super-admin/universities", icon: Icons.layers } },
    { kind: "item", item: { label: t("nav.faculties"),    to: "/super-admin/faculties",    icon: Icons.clipboard } },
    { kind: "item", item: { label: t("nav.departments"),  to: "/super-admin/departments",  icon: Icons.grid } },
    {
      kind: "group",
      group: {
        key: "korisnici", label: t("nav.users"), icon: SectionIcons.studenti,
        items: [
          { label: t("nav.assistants"), to: "/super-admin/assistants", icon: Icons.users },
          { label: t("nav.students"),   to: "/super-admin/students",   icon: Icons.userCheck },
          { label: t("nav.managers"),   to: "/super-admin/managers",   icon: Icons.checkSquare },
        ],
      },
    },
  ];
}

export function getFacultyManagerNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.home"),        to: "/faculty-manager",             icon: Icons.home } },
    { kind: "item", item: { label: t("nav.assistants"),  to: "/faculty-manager/assistants",  icon: Icons.users } },
    { kind: "item", item: { label: t("nav.students"),    to: "/faculty-manager/students",    icon: Icons.userCheck } },
    { kind: "item", item: { label: t("nav.departments"), to: "/faculty-manager/departments", icon: Icons.grid } },
  ];
}

export function getAssistantNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.home"), to: "/assistant", icon: Icons.home } },

    {
      kind: "group",
      group: {
        key: "studenti", label: t("nav.students"), icon: SectionIcons.studenti,
        items: [
          { label: t("nav.students"),  to: "/assistant/students",       icon: Icons.users },
          { label: "Aktivnost",        to: "/assistant/students/trend", icon: Icons.activity },
        ],
      },
    },

    {
      kind: "group",
      group: {
        key: "nastava", label: t("nav.teaching"), icon: SectionIcons.nastava,
        items: [
          { label: "Predmeti",       to: "/assistant/subjects",     icon: Icons.book },
          { label: "Termini",        to: "/assistant/sessions",     icon: Icons.calendar },
          { label: "Tabele",         to: "/assistant/score-sheets", icon: Icons.table },
          { label: "Objave",         to: "/assistant/posts",        icon: Icons.clipboard,   requiredFeature: "posts" },
          { label: "Materijali",     to: "/assistant/materials",    icon: Icons.layers,      requiredFeature: "materials" },
          { label: "Provera znanja", to: "/assistant/knowledge",    icon: Icons.checkSquare, requiredFeature: "quizzes" },
        ],
      },
    },

    {
      kind: "group",
      group: {
        key: "evidencija", label: t("nav.attendance"), icon: SectionIcons.evidencija,
        items: [
          { label: "Prisustva",  to: "/assistant/attendances",      icon: Icons.checkSquare },
          { label: "Izostanci",  to: "/assistant/absences",         icon: Icons.userMinus },
          { label: t("nav.calendar"), to: "/assistant/calendar",   icon: Icons.calendarAlt },
          { label: "Poređenje",  to: "/assistant/sessions/compare", icon: Icons.intersect },
          { label: "QR Kod",     to: "/assistant/qr",               icon: Icons.qrCode },
        ],
      },
    },

    {
      kind: "group",
      group: {
        key: "analitika", label: t("nav.analytics"), icon: SectionIcons.analitika,
        requiredFeature: "analytics",
        items: [
          { label: t("nav.analytics"), to: "/assistant/analytics",         icon: Icons.barChart },
          { label: "Izveštaji",        to: "/assistant/reports",            icon: Icons.report },
          { label: "Komparacija",      to: "/assistant/analytics/compare",  icon: Icons.compare },
        ],
      },
    },

    {
      kind: "group",
      group: {
        key: "forme", label: t("nav.forms"), icon: SectionIcons.forme,
        requiredFeature: "forms",
        items: [
          { label: t("nav.forms"), to: "/assistant/forms", icon: Icons.formIcon },
        ],
      },
    },
  ];
}

// Legacy static exports for any file that still imports them directly
// (will be removed once all callers use the factory functions)
export const STUDENT_NAV: NavEntry[] = getStudentNav(((k: string) => k) as unknown as TFunction);
export const SUPER_ADMIN_NAV: NavEntry[] = getSuperAdminNav(((k: string) => k) as unknown as TFunction);
export const FACULTY_MANAGER_NAV: NavEntry[] = getFacultyManagerNav(((k: string) => k) as unknown as TFunction);
export const ASSISTANT_NAV: NavEntry[] = getAssistantNav(((k: string) => k) as unknown as TFunction);
