import type { NavEntry } from "../types/NavItem";
import { Icons, SectionIcons } from "../shared/components/icons/LayoutIcons";

export const STUDENT_NAV: NavEntry[] = [
  { kind: "item",  item: { label: "Pregled",    to: "/dashboard",          icon: Icons.home } },
  {
    kind: "group",
    group: {
      key: "nastava", label: "Nastava", icon: SectionIcons.nastavaS,
      items: [
        { label: "Kalendar",    to: "/dashboard/calendar", icon: Icons.calendarAlt },
        { label: "Moji poeni",  to: "/dashboard/grades",   icon: Icons.grades },
      ],
    },
  },
  {
    kind: "group",
    group: {
      key: "evidencija", label: "Evidencija", icon: SectionIcons.evidencijaS,
      items: [
        { label: "Skeniraj QR", to: "/dashboard/scan", icon: Icons.scan },
      ],
    },
  },
];

export const ASSISTANT_NAV: NavEntry[] = [
  { kind: "item", item: { label: "Početna", to: "/assistant", icon: Icons.home } },

  {
    kind: "group",
    group: {
      key: "studenti", label: "Studenti", icon: SectionIcons.studenti,
      items: [
        { label: "Lista studenata", to: "/assistant/students",       icon: Icons.users },
        { label: "Aktivnost",       to: "/assistant/students/trend", icon: Icons.activity },
      ],
    },
  },

  {
    kind: "group",
    group: {
      key: "nastava", label: "Nastava", icon: SectionIcons.nastava,
      items: [
        { label: "Predmeti",       to: "/assistant/subjects",    icon: Icons.book },
        { label: "Termini",        to: "/assistant/sessions",    icon: Icons.calendar },
        { label: "Tabele",         to: "/assistant/score-sheets",icon: Icons.table },
        { label: "Objave",         to: "/assistant/posts",       icon: Icons.clipboard },
        { label: "Materijali",     to: "/assistant/materials",   icon: Icons.layers },
        { label: "Provera znanja", to: "/assistant/knowledge",   icon: Icons.checkSquare },
      ],
    },
  },

  {
    kind: "group",
    group: {
      key: "evidencija", label: "Evidencija", icon: SectionIcons.evidencija,
      items: [
        { label: "Prisustva",  to: "/assistant/attendances",      icon: Icons.checkSquare },
        { label: "Izostanci",  to: "/assistant/absences",         icon: Icons.userMinus },
        { label: "Kalendar",   to: "/assistant/calendar",         icon: Icons.calendarAlt },
        { label: "Poređenje",  to: "/assistant/sessions/compare", icon: Icons.intersect },
        { label: "QR Kod",     to: "/assistant/qr",               icon: Icons.qrCode },
      ],
    },
  },

  {
    kind: "group",
    group: {
      key: "analitika", label: "Analitika", icon: SectionIcons.analitika,
      items: [
        { label: "Analitika",   to: "/assistant/analytics",         icon: Icons.barChart },
        { label: "Izveštaji",   to: "/assistant/reports",           icon: Icons.report },
        { label: "Komparacija", to: "/assistant/analytics/compare", icon: Icons.compare },
      ],
    },
  },

  {
    kind: "group",
    group: {
      key: "forme", label: "Forme", icon: SectionIcons.forme,
      items: [
        { label: "Forme", to: "/assistant/forms", icon: Icons.formIcon },
      ],
    },
  },
];
