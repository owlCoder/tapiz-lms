// Static navigation arrays for student and assistant roles.
import type { NavItem } from "../types/NavItem";
import { Icons } from "../components/icons/LayoutIcons";

export const STUDENT_NAV: NavItem[] = [
  { label: "Pregled",         to: "/dashboard",          icon: Icons.home        },
  { label: "Kalendar",        to: "/dashboard/calendar", icon: Icons.calendarAlt, sectionHeader: "Nastava" },
  { label: "Moji poeni",      to: "/dashboard/grades",   icon: Icons.grades      },
  { label: "Skeniraj QR kod", to: "/dashboard/scan",     icon: Icons.scan,        sectionHeader: "Evidencija"   },
];

export const ASSISTANT_NAV: NavItem[] = [
  { label: "Početna",     to: "/assistant",                   icon: Icons.home        },
  { label: "Studenti",    to: "/assistant/students",          icon: Icons.users,       sectionHeader: "Studenti"  },
  { label: "Aktivnost",   to: "/assistant/students/trend",    icon: Icons.activity    },
  { label: "Predmeti",    to: "/assistant/subjects",          icon: Icons.book,        sectionHeader: "Nastava"   },
  { label: "Termini",     to: "/assistant/sessions",          icon: Icons.calendar    },
  { label: "Prisustva",   to: "/assistant/attendances",       icon: Icons.checkSquare },
  { label: "Izostanci",   to: "/assistant/absences",          icon: Icons.userMinus   },
  { label: "Kalendar",    to: "/assistant/calendar",          icon: Icons.calendarAlt },
  { label: "Analitika",   to: "/assistant/analytics",         icon: Icons.barChart,    sectionHeader: "Analitika" },
  { label: "Komparacija", to: "/assistant/analytics/compare", icon: Icons.compare     },
  { label: "Por. termina", to: "/assistant/sessions/compare",  icon: Icons.repeat      },
  { label: "Tabele",      to: "/assistant/score-sheets",      icon: Icons.table       },
  { label: "Forme",       to: "/assistant/forms",             icon: Icons.formIcon    },
  { label: "QR Kod",      to: "/assistant/qr",                icon: Icons.qrCode,      sectionHeader: "Evidencija"    },
];
