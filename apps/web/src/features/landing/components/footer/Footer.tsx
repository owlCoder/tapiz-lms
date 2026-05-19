import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useNamespace } from '../../../../i18n/useNamespace';
import { LogoMark } from "../../../../shared/components/icons";

/* ─── Legal dialog ───────────────────────────────────────── */
function LegalDialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const { t } = useNamespace('landing');
  return (
    <div className="fixed inset-0 z-200 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div className="w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden"
        style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", animation: "fadeUp 0.2s ease both" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 shrink-0" style={{ borderBottom: "1px solid var(--color-border)" }}>
          <div>
            <div className="text-[10px] font-mono font-bold tracking-widest mb-0.5" style={{ color: "var(--color-primary-300)" }}>{t("landing.footer.legalPrefix")}</div>
            <h2 className="font-display font-bold text-lg text-txt-1">{title}</h2>
          </div>
          <button onClick={onClose} className="p-2 transition-colors" style={{ color: "var(--color-txt-4)", background: "none", border: "none", cursor: "pointer" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--color-txt-1)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--color-txt-4)")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        {/* Content */}
        <div className="overflow-y-auto px-6 py-5 flex-1 text-sm leading-relaxed space-y-4" style={{ color: "var(--color-txt-3)" }}>
          {children}
        </div>
        <div className="px-6 py-4 shrink-0 flex justify-end" style={{ borderTop: "1px solid var(--color-border)" }}>
          <button onClick={onClose} className="btn-primary text-sm px-5 py-2">{t("common.understand")}</button>
        </div>
      </div>
    </div>
  );
}

function PrivacyPolicy({ onClose }: { onClose: () => void }) {
  const { t } = useNamespace('landing');
  const sections = t("landing.footer.privacySections", { returnObjects: true }) as Array<{ title: string; text: string }>;
  return (
    <LegalDialog title={t("landing.footer.privacyTitle")} onClose={onClose}>
      <p className="text-xs font-mono" style={{ color: "var(--color-txt-4)" }}>{t("landing.footer.lastUpdated")}</p>
      {sections.map((s, i) => (
        <React.Fragment key={i}>
          <h3 className="font-bold text-txt-1">{s.title}</h3>
          <p>{s.text}</p>
        </React.Fragment>
      ))}
    </LegalDialog>
  );
}

function TermsOfService({ onClose }: { onClose: () => void }) {
  const { t } = useNamespace('landing');
  const sections = t("landing.footer.termsSections", { returnObjects: true }) as Array<{ title: string; text: string }>;
  return (
    <LegalDialog title={t("landing.footer.termsTitle")} onClose={onClose}>
      <p className="text-xs font-mono" style={{ color: "var(--color-txt-4)" }}>{t("landing.footer.lastUpdated")}</p>
      {sections.map((s, i) => (
        <React.Fragment key={i}>
          <h3 className="font-bold text-txt-1">{s.title}</h3>
          <p>{s.text}</p>
        </React.Fragment>
      ))}
    </LegalDialog>
  );
}

/* ─── Icons ──────────────────────────────────────────────── */
function FooterIcon({ d, viewBox = "0 0 24 24" }: { d: string | React.ReactNode; viewBox?: string }) {
  return (
    <svg width="13" height="13" viewBox={viewBox} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 opacity-50">
      {typeof d === "string" ? <path d={d} /> : d}
    </svg>
  );
}

/* ─── Footer ─────────────────────────────────────────────── */
export function Footer() {
  const { t } = useNamespace('landing');
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  const NAV = [
    {
      heading: t("landing.footer.columns.product"),
      links: [
        { label: t("landing.footer.links.features"), href: "#features", icon: <FooterIcon d={<><rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.8"/><rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.8"/><rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.8"/><polyline points="14,16 16,18 20,13" stroke="currentColor" strokeWidth="1.8"/></> } /> },
        { label: t("landing.footer.links.pricing"), href: "#pricing", icon: <FooterIcon d={<><rect x="2" y="5" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="1.8"/><path d="M2 10h20" stroke="currentColor" strokeWidth="1.8"/></>} /> },
        { label: t("landing.footer.links.faq"), href: "#faq", icon: <FooterIcon d={<><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="17" r=".5" fill="currentColor" stroke="none"/></>} /> },
      ],
    },
    {
      heading: t("landing.footer.columns.access"),
      links: [
        { label: t("landing.footer.links.login"), to: "/login", icon: <FooterIcon d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" /> },
        { label: t("landing.footer.links.register"), to: "/register", icon: <FooterIcon d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6" /> },
        { label: t("landing.footer.links.forgotPassword"), to: "/forgot-password", icon: <FooterIcon d="M15 7h3a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-3M7 7H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h3M10 10h4M10 14h4" /> },
      ],
    },
    {
      heading: t("landing.footer.columns.system"),
      links: [
        { label: t("landing.footer.links.statusPage"), to: "/status", icon: <FooterIcon d={<><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2" stroke="currentColor" strokeWidth="1.8"/></>} /> },
        { label: t("landing.footer.links.changelog"), to: "/changelog", icon: <FooterIcon d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" /> },
      ],
    },
  ];

  return (
    <>
      {showPrivacy && <PrivacyPolicy onClose={() => setShowPrivacy(false)} />}
      {showTerms && <TermsOfService onClose={() => setShowTerms(false)} />}

      <footer style={{ background: "var(--color-ink-200)", borderTop: "1px solid var(--color-border)" }}>
        <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-10">

          {/* Brand */}
          <div className="max-w-xs">
            <div className="flex items-center gap-2.5 mb-4">
              <LogoMark size={28} className="bg-primary-900 text-white" />
              <span className="font-display font-bold text-base tracking-tight" style={{ color: "var(--color-txt-1)" }}>Tapiz LMS</span>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: "var(--color-txt-4)", fontFamily: "var(--font-mono)" }}>
              {t("landing.footer.tagline")}
            </p>
            <div className="flex items-center gap-2 mt-5">
              <span className="w-1.5 h-1.5 rounded-full bg-good animate-pulse" />
              <Link to="/status" className="text-[10px] font-mono tracking-widest transition-colors hover:text-primary-300" style={{ color: "var(--color-txt-4)" }}>
                {t("landing.footer.status")}
              </Link>
            </div>
          </div>

          {/* Nav cols */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 sm:gap-10">
            {NAV.map((col) => (
              <div key={col.heading}>
                <div className="text-[10px] font-bold tracking-widest uppercase mb-4" style={{ color: "var(--color-txt-4)", fontFamily: "var(--font-mono)" }}>
                  {col.heading}
                </div>
                <ul className="flex flex-col gap-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      {"to" in link ? (
                        <Link to={link.to!} className="flex items-center gap-2 text-sm transition-colors duration-150 hover:text-primary-300" style={{ color: "var(--color-txt-3)" }}>
                          {link.icon}
                          {link.label}
                        </Link>
                      ) : (
                        <a href={(link as { href: string }).href} className="flex items-center gap-2 text-sm transition-colors duration-150 hover:text-primary-300" style={{ color: "var(--color-txt-3)" }}>
                          {link.icon}
                          {link.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div style={{ borderTop: "1px solid var(--color-border)" }}>
          <div className="max-w-6xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-[10px] font-mono tracking-widest" style={{ color: "var(--color-txt-4)" }}>
              {t("common.copyright", { year: new Date().getFullYear() })}
            </span>
            <div className="flex items-center gap-5">
              <button onClick={() => setShowPrivacy(true)}
                className="text-[11px] transition-colors hover:text-primary-300"
                style={{ color: "var(--color-txt-4)", background: "none", border: "none", cursor: "pointer" }}>
                {t("landing.footer.privacy")}
              </button>
              <button onClick={() => setShowTerms(true)}
                className="text-[11px] transition-colors hover:text-primary-300"
                style={{ color: "var(--color-txt-4)", background: "none", border: "none", cursor: "pointer" }}>
                {t("landing.footer.terms")}
              </button>
              <span className="text-[10px] font-mono" style={{ color: "var(--color-txt-4)" }}>{t("common.encrypted")}</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
