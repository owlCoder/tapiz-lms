import { Link } from "react-router-dom";

interface Plan {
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

const PLANS: Plan[] = [
  {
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

function CheckIcon({ color }: { color: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function PricingSection() {
  return (
    <section id="pricing" style={{ background: "var(--color-ink-100)" }} className="pb-20 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">

        <div className="text-center mb-14">
          <span
            className="inline-block text-[11px] font-bold tracking-wider mb-3 px-3 py-1"
            style={{ color: "#534AB7", background: "rgba(83,74,183,0.1)", border: "1px solid rgba(83,74,183,0.25)" }}
          >
            CENOVNIK
          </span>
          <h2
            className="text-[clamp(1.6rem,3.5vw,2.6rem)] font-black tracking-tight leading-tight"
            style={{ color: "var(--color-txt-1)" }}
          >
            Transparentne cene.<br />Bez iznenađenja.
          </h2>
          <p className="text-sm mt-3 max-w-sm mx-auto" style={{ color: "var(--color-txt-3)" }}>
            Tapiz je besplatan tokom beta faze. Svi planovi uključuju sigurnost, podršku i redovne nadogradnje.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className="flex flex-col relative"
              style={{
                background: plan.highlighted
                  ? `color-mix(in srgb, var(--color-primary-300) 6%, var(--color-ink-200))`
                  : "var(--color-ink-200)",
                border: plan.highlighted
                  ? "1px solid color-mix(in srgb, var(--color-primary-300) 35%, transparent)"
                  : "1px solid var(--color-border)",
              }}
            >
              {plan.badge && (
                <div
                  className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 text-[9px] font-black tracking-widest whitespace-nowrap"
                  style={{ background: plan.badgeColor ?? plan.accent, color: "#fff" }}
                >
                  {plan.badge}
                </div>
              )}

              <div className="p-7 flex flex-col flex-1">
                {/* Plan name */}
                <div
                  className="text-[10px] font-bold tracking-widest mb-3"
                  style={{ color: plan.accent }}
                >
                  {plan.name.toUpperCase()}
                </div>

                {/* Price */}
                <div className="mb-1">
                  <span
                    className="text-3xl font-black tracking-tight"
                    style={{ color: "var(--color-txt-1)" }}
                  >
                    {plan.price}
                  </span>
                </div>
                {plan.period && (
                  <div className="text-[11px] mb-4" style={{ color: "var(--color-txt-4)" }}>
                    {plan.period}
                  </div>
                )}

                {/* Divider */}
                <div className="my-4" style={{ borderTop: "1px solid var(--color-border)" }} />

                {/* Desc */}
                <p className="text-sm mb-5 leading-relaxed" style={{ color: "var(--color-txt-3)" }}>
                  {plan.desc}
                </p>

                {/* Features */}
                <ul className="flex flex-col gap-2.5 mb-8 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2.5 text-sm" style={{ color: "var(--color-txt-2)" }}>
                      <span className="shrink-0"><CheckIcon color={plan.highlighted ? "var(--color-primary-300)" : plan.accent} /></span>
                      {f}
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <Link
                  to={plan.ctaLink}
                  className="mt-auto flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-bold transition-all duration-200"
                  style={
                    plan.highlighted
                      ? {
                          background: "var(--color-primary-300)",
                          color: "#000",
                          border: "1px solid var(--color-primary-300)",
                        }
                      : {
                          background: "transparent",
                          color: plan.accent,
                          border: `1px solid ${plan.accent}50`,
                        }
                  }
                  onMouseEnter={(e) => {
                    if (!plan.highlighted) {
                      (e.currentTarget as HTMLAnchorElement).style.background = `${plan.accent}12`;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!plan.highlighted) {
                      (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
                    }
                  }}
                >
                  {plan.cta}
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                  </svg>
                </Link>
              </div>
            </div>
          ))}
        </div>

        <p className="text-center text-xs mt-8" style={{ color: "var(--color-txt-4)" }}>
          Svi planovi uključuju SSL enkripciju, automatske backup-ove i prioritetne sigurnosne nadogradnje.
        </p>
      </div>
    </section>
  );
}
