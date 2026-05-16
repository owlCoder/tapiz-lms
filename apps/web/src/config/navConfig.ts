// Static navigation arrays for student and assistant roles.
import type { NavItem } from "../types/NavItem";
import { Icons, SectionIcons } from "../components/icons/LayoutIcons";

export const STUDENT_NAV: NavItem[] = [
  { label: "Pregled", to: "/dashboard", icon: Icons.home },

  { label: "Kalendar", to: "/dashboard/calendar", icon: Icons.calendarAlt, sectionHeader: "Nastava", sectionKey: "nastava", sectionIcon: SectionIcons.nastavaS },
  { label: "Moji poeni", to: "/dashboard/grades", icon: Icons.grades },
  { label: "Skeniraj QR", to: "/dashboard/scan", icon: Icons.scan, sectionHeader: "Evidencija", sectionKey: "evidencija", sectionIcon: SectionIcons.evidencijaS },
  { label: "Provera znanja", to: "/dashboard/knowledge", icon: Icons.checkSquare, sectionHeader: "Provera znanja", sectionKey: "znanje", sectionIcon: SectionIcons.evidencijaS },
];

export const ASSISTANT_NAV: NavItem[] = [
  { label: "Početna", to: "/assistant", icon: Icons.home },

  { label: "Studenti", to: "/assistant/students", icon: Icons.users, sectionHeader: "Studenti", sectionKey: "studenti", sectionIcon: SectionIcons.studenti },
  { label: "Aktivnost", to: "/assistant/students/trend", icon: Icons.activity },

  { label: "Predmeti", to: "/assistant/subjects", icon: Icons.book, sectionHeader: "Nastava", sectionKey: "nastava", sectionIcon: SectionIcons.nastava },
  { label: "Termini", to: "/assistant/sessions", icon: Icons.calendar },
  { label: "Tabele", to: "/assistant/score-sheets", icon: Icons.table },
  { label: "Objave", to: "/assistant/posts", icon: Icons.clipboard },
  { label: "Materijali", to: "/assistant/materials", icon: Icons.layers },
  { label: "Provera znanja", to: "/assistant/knowledge", icon: Icons.checkSquare },

  { label: "Prisustva", to: "/assistant/attendances", icon: Icons.checkSquare, sectionHeader: "Evidencija", sectionKey: "evidencija", sectionIcon: SectionIcons.evidencija },
  { label: "Izostanci", to: "/assistant/absences", icon: Icons.userMinus },
  { label: "Kalendar", to: "/assistant/calendar", icon: Icons.calendarAlt },
  { label: "Poređenje", to: "/assistant/sessions/compare", icon: Icons.intersect },
  { label: "QR Kod", to: "/assistant/qr", icon: Icons.qrCode },

  { label: "Analitika", to: "/assistant/analytics", icon: Icons.barChart, sectionHeader: "Analitika", sectionKey: "analitika", sectionIcon: SectionIcons.analitika },
  { label: "Izveštaji", to: "/assistant/reports", icon: Icons.report },
  { label: "Komparacija", to: "/assistant/analytics/compare", icon: Icons.compare },

  { label: "Forme", to: "/assistant/forms", icon: Icons.formIcon, sectionHeader: "Forme", sectionKey: "forme", sectionIcon: SectionIcons.forme },
];
