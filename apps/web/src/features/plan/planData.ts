import type { PlanType } from "./planConfig";

export interface PlanDef {
  type: PlanType;
  name: string;
  price: string;
  period?: string;
  badge?: string;
  badgeColor?: string;
  accent: string;
  desc: string;
  features: string[];
  cta: string;
  ctaLink: string;
  highlighted: boolean;
}

export const PLANS: PlanDef[] = [
  {
    type: "starter",
    name: "Starter",
    price: "Besplatno",
    accent: "#378ADD",
    badge: "UVEK BESPLATNO",
    badgeColor: "#378ADD",
    desc: "Sve što je potrebno za jedan predmet ili pilotiranje sistema.",
    features: [
      "Do 2 predmeta",
      "QR evidencija prisustva",
      "Bodovne tabele",
      "PDF izvoz",
      "2FA zaštita",
    ],
    cta: "Počni odmah",
    ctaLink: "/register",
    highlighted: false,
  },
  {
    type: "pro",
    name: "Pro",
    price: "Besplatno",
    period: "tokom beta faze",
    accent: "var(--color-primary-300)",
    badge: "NAJPOPULARNIJI",
    badgeColor: "#1D9E75",
    desc: "Pun pristup svim funkcionalnostima za aktivne asistente i nastavnike.",
    features: [
      "Neograničen broj predmeta",
      "Napredna analitika i trendovi",
      "Upravljanje studentima i grupama",
      "CSV + PDF izvoz",
      "Kvizovi i provera znanja",
      "Izveštaji o izostancima",
      "Prioritetna podrška",
    ],
    cta: "Kreirajte Pro nalog",
    ctaLink: "/register",
    highlighted: true,
  },
  {
    type: "institution",
    name: "Institucija",
    price: "Po dogovoru",
    accent: "#534AB7",
    desc: "Za fakultete i univerzitete koji žele centralizovano upravljanje.",
    features: [
      "Sve iz Pro plana",
      "Višekorisnički admin panel",
      "SSO integracija",
      "Prilagođen onboarding",
      "SLA garancija dostupnosti",
      "Dedicirani account manager",
    ],
    cta: "Kontaktirajte nas",
    ctaLink: "mailto:admin@example.com",
    highlighted: false,
  },
];
