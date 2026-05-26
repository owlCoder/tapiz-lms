import type { FeatureKey } from "../models/planConfig";

interface Props {
  feature: FeatureKey;
}

const FEATURE_LABELS: Record<FeatureKey, string> = {
  qr_attendance: "QR prisustvo",
  score_sheets: "Tabele bodova",
  pdf_export: "PDF izvoz",
  two_fa: "Dvofaktorska autentifikacija",
  analytics: "Analitika",
  quizzes: "Kvizovi",
  practical_activities: "Praktične aktivnosti",
  forms: "Formulari",
  absence_reports: "Izveštaji o odsustvima",
  csv_export: "CSV izvoz",
  notifications: "Notifikacije",
  posts: "Objave",
  materials: "Materijali",
};

export function UpgradePrompt({ feature }: Props) {
  const label = FEATURE_LABELS[feature] ?? feature;
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded border border-border bg-ink-200 p-8 text-center">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-txt-4">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
      <div>
        <div className="text-sm font-semibold text-txt-1">{label}</div>
        <div className="mt-1 text-xs text-txt-4">Ova funkcionalnost zahteva Pro plan.</div>
      </div>
      <a
        href="mailto:admin@tapiz.rs"
        className="mt-1 inline-flex items-center gap-1.5 rounded bg-ink-300 px-3 py-1.5 text-xs font-medium text-txt-2 no-underline hover:text-txt-1"
      >
        Kontaktirajte administratora
      </a>
    </div>
  );
}
