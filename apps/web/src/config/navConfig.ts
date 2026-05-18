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

export const SUPER_ADMIN_NAV: NavEntry[] = [
  { kind: "item", item: { label: "Početna",    to: "/super-admin",              icon: Icons.home } },
  { kind: "item", item: { label: "Univerziteti", to: "/super-admin/universities", icon: Icons.layers } },
  { kind: "item", item: { label: "Fakulteti",    to: "/super-admin/faculties",    icon: Icons.clipboard } },
  { kind: "item", item: { label: "Departmani",   to: "/super-admin/departments",  icon: Icons.grid } },
  { kind: "item", item: { label: "Asistenti",    to: "/super-admin/assistants",   icon: Icons.users } },
  { kind: "item", item: { label: "Studenti",     to: "/super-admin/students",     icon: Icons.userCheck } },
  { kind: "item", item: { label: "Menadžeri",    to: "/super-admin/managers",     icon: Icons.checkSquare } },
];

export const FACULTY_MANAGER_NAV: NavEntry[] = [
  { kind: "item", item: { label: "Početna",    to: "/faculty-manager",             icon: Icons.home } },
  { kind: "item", item: { label: "Asistenti",  to: "/faculty-manager/assistants",  icon: Icons.users } },
  { kind: "item", item: { label: "Studenti",   to: "/faculty-manager/students",    icon: Icons.userCheck } },
  { kind: "item", item: { label: "Departmani", to: "/faculty-manager/departments", icon: Icons.grid } },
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
        { label: "Objave",         to: "/assistant/posts",       icon: Icons.clipboard,    requiredFeature: "posts" },
        { label: "Materijali",     to: "/assistant/materials",   icon: Icons.layers,       requiredFeature: "materials" },
        { label: "Provera znanja", to: "/assistant/knowledge",   icon: Icons.checkSquare,  requiredFeature: "quizzes" },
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
      requiredFeature: "analytics",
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
      requiredFeature: "forms",
      items: [
        { label: "Forme", to: "/assistant/forms", icon: Icons.formIcon },
      ],
    },
  },
];
