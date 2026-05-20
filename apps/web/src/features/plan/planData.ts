import { PLAN_ACCENTS, PLAN_LABELS, type PlanType } from "./planConfig";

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
    name: PLAN_LABELS.starter,
    price: "Besplatno",
    accent: PLAN_ACCENTS.starter,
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
    name: PLAN_LABELS.pro,
    price: "Besplatno",
    period: "tokom beta faze",
    accent: PLAN_ACCENTS.pro,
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
    name: PLAN_LABELS.institution,
    price: "Po dogovoru",
    accent: PLAN_ACCENTS.institution,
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
