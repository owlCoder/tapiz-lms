import { ActivityMenu, Book, Users, Calendar, QrCode } from "../shared/components/icons";

export const ONBOARDING_KEY = "tapiz_onboarding_done";

export const STEPS = [
  {
    id: "welcome" as const,
    title: "Uvod u Tapiz",
    subtitle: "Kratki pregled platforme i osnovnih koraka za početak rada.",
    icon: ActivityMenu,
  },
  {
    id: "subject" as const,
    title: "Predmet",
    subtitle: "Predmet je osnova svega. Studenti se upisuju na predmet, a termini se kreiraju u okviru predmeta.",
    icon: Book,
  },
  {
    id: "students" as const,
    title: "Studenti",
    subtitle: "Upravljanje studentima i upisom na predmete.",
    icon: Users,
  },
  {
    id: "session" as const,
    title: "Termini",
    subtitle: "Kreirajte termin kako bi studenti mogli evidentirati prisustvo.",
    icon: Calendar,
  },
  {
    id: "qr" as const,
    title: "QR Kod",
    subtitle: "QR kod se automatski generiše za svaki termin i omogućava brzo skeniranje prisustva.",
    icon: QrCode,
  },
] as const;