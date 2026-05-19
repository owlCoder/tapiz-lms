import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useNamespace } from '../../../../i18n/useNamespace';
import { useAuth } from "../../../../features/auth/hooks/useAuth";
import { LogoMark } from "../../../../shared/components/icons";
import { useTheme } from "../../../../shared/hooks/useTheme";
import { LanguageSwitcher } from "../../../../shared/components/ui/LanguageSwitcher";
import { useLanguage, type Language } from "../../../../contexts/LanguageContext";

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
      style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function PricingIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20" />
    </svg>
  );
}

function FaqIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <circle cx="12" cy="17" r=".5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ProductIcon1() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="5.5" y="5.5" width="2" height="2" rx=".4" fill="currentColor" stroke="none" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="16.5" y="5.5" width="2" height="2" rx=".4" fill="currentColor" stroke="none" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="5.5" y="16.5" width="2" height="2" rx=".4" fill="currentColor" stroke="none" />
      <polyline points="14,16 16,18 20,13" />
    </svg>
  );
}

function ProductIcon2() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M3 14h18M9 9v9M15 9v9" strokeWidth="1.3" />
    </svg>
  );
}

function ProductIcon3() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3v18h18" /><path d="M7 16l4-5 4 3 5-6" />
    </svg>
  );
}

function ProductIcon4() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2L4 6v6c0 5.25 3.5 9.74 8 11 4.5-1.26 8-5.75 8-11V6L12 2Z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

const PRODUCT_ICONS = [<ProductIcon1 />, <ProductIcon2 />, <ProductIcon3 />, <ProductIcon4 />];

function MobileLangTiles() {
  const { t } = useNamespace('landing');
  const { language, setLanguage } = useLanguage();

  const OPTIONS: { value: Language; label: string; short: string }[] = [
    { value: 'sr',      label: t('language.sr'),     short: t('language.srShort') },
    { value: 'sr-Cyrl', label: t('language.srCyrl'), short: t('language.srCyrlShort') },
    { value: 'en',      label: t('language.en'),     short: t('language.enShort') },
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {OPTIONS.map(opt => {
        const active = opt.value === language;
        return (
          <button
            key={opt.value}
            onClick={() => setLanguage(opt.value)}
            className="flex flex-col items-center gap-1 py-2.5 px-1 text-center transition-colors duration-150"
            style={{
              border: `1px solid ${active ? 'var(--color-primary-300)' : 'var(--color-border)'}`,
              background: active ? 'rgba(94,231,255,0.07)' : 'transparent',
              color: active ? 'var(--color-primary-300)' : 'var(--color-txt-3)',
            }}
          >
            <span className="font-mono text-xs font-bold">{opt.short}</span>
            <span className="text-[10px]" style={{ color: active ? 'var(--color-primary-300)' : 'var(--color-txt-4)' }}>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Navbar() {
  const { t } = useNamespace('landing');
  const { user, isAuthenticated, isLoading } = useAuth();
  const { theme, setTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [productOpen, setProductOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const PRODUCT_ITEMS = [
    { icon: PRODUCT_ICONS[0], label: t("landing.navbar.features.qrAttendance"), desc: t("landing.navbar.features.qrAttendanceDesc"), href: "#features" },
    { icon: PRODUCT_ICONS[1], label: t("landing.navbar.features.scoresheets"), desc: t("landing.navbar.features.scoresheetsDesc"), href: "#features" },
    { icon: PRODUCT_ICONS[2], label: t("landing.navbar.features.analytics"), desc: t("landing.navbar.features.analyticsDesc"), href: "#features" },
    { icon: PRODUCT_ICONS[3], label: t("landing.navbar.features.security"), desc: t("landing.navbar.features.securityDesc"), href: "#features" },
  ];

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setProductOpen(false);
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  return (
    <>
      <header
        className="landing-nav fixed top-0 left-0 right-0 z-50 transition-all duration-300"
        style={scrolled
          ? { background: "color-mix(in srgb, var(--color-ink-200) 88%, transparent)", borderBottom: "1px solid var(--color-border)", backdropFilter: "blur(12px)" }
          : { background: "color-mix(in srgb, var(--color-ink-100) 70%, transparent)", borderBottom: "1px solid transparent", backdropFilter: "blur(8px)" }
        }
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">

          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <LogoMark size={28} className="bg-primary-900 text-white" />
            <span className="font-display font-bold text-base tracking-tight" style={{ color: "var(--color-txt-1)" }}>Tapiz LMS</span>
          </Link>

          {/* Center nav — desktop */}
          <nav className="hidden md:flex items-center gap-0.5">
            {/* Product dropdown */}
            <div
              className="relative"
              ref={dropdownRef}
              onMouseEnter={() => setProductOpen(true)}
              onMouseLeave={() => setProductOpen(false)}
            >
              <button
                className="flex items-center gap-1.5 px-3.5 py-2 text-sm transition-colors duration-150"
                style={{ color: productOpen ? "var(--color-txt-1)" : "var(--color-txt-3)", background: "transparent", border: "none", cursor: "pointer" }}
              >
                {t("landing.navbar.product")} <ChevronIcon open={productOpen} />
              </button>

              <div
                className="absolute top-full left-1/2 -translate-x-1/2 pt-2 w-72"
                style={{ pointerEvents: productOpen ? "auto" : "none" }}
              >
                <div
                  className="overflow-hidden transition-all duration-200 origin-top"
                  style={{
                    background: "var(--color-ink-200)",
                    border: "1px solid var(--color-border)",
                    boxShadow: "0 16px 48px -8px rgba(0,0,0,0.45)",
                    opacity: productOpen ? 1 : 0,
                    transform: productOpen ? "scaleY(1) translateY(0)" : "scaleY(0.92) translateY(-6px)",
                    transition: "opacity 0.18s ease, transform 0.18s ease",
                  }}
                >
                  <div className="h-px w-full" style={{ background: "linear-gradient(90deg, transparent, var(--color-primary-300), transparent)" }} />
                  <div className="p-2">
                    {PRODUCT_ITEMS.map((item) => (
                      <a
                        key={item.label}
                        href={item.href}
                        onClick={() => setProductOpen(false)}
                        className="flex items-start gap-3 px-3 py-2.5 group"
                        style={{ color: "var(--color-txt-2)", transition: "background 0.12s" }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--color-ink-300)")}
                        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                      >
                        <span className="mt-0.5 shrink-0 opacity-60 group-hover:opacity-100 transition-opacity" style={{ color: "var(--color-primary-300)" }}>{item.icon}</span>
                        <div>
                          <div className="text-sm font-semibold leading-none mb-1" style={{ color: "var(--color-txt-1)" }}>{item.label}</div>
                          <div className="text-[11px]" style={{ color: "var(--color-txt-4)" }}>{item.desc}</div>
                        </div>
                      </a>
                    ))}
                  </div>
                  <div className="px-5 py-2.5 flex items-center justify-between" style={{ borderTop: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}>
                    <span className="flex items-center gap-1.5 text-[10px] font-mono" style={{ color: "var(--color-txt-4)" }}>
                      <span className="w-1.5 h-1.5 rounded-full bg-good animate-pulse" />{t("common.beta")}
                    </span>
                    <a href="#pricing" onClick={() => setProductOpen(false)} className="text-[11px] font-semibold hover:underline" style={{ color: "var(--color-primary-300)" }}>{t("landing.navbar.viewPlans")}</a>
                  </div>
                </div>
              </div>
            </div>

            {[
              { label: t("landing.navbar.pricing"), href: "#pricing", icon: <PricingIcon /> },
              { label: t("landing.navbar.faq"), href: "#faq", icon: <FaqIcon /> },
            ].map((item) => (
              <a key={item.href} href={item.href} className="flex items-center gap-1.5 px-3.5 py-2 text-sm transition-colors duration-150 hover:text-txt-1" style={{ color: "var(--color-txt-3)" }}>
                <span className="opacity-60">{item.icon}</span>
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right — desktop */}
          <div className="flex items-center gap-2">
            <LanguageSwitcher variant="full" />

            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-2 transition-colors duration-150"
              style={{ color: "var(--color-txt-4)", background: "transparent", border: "none", cursor: "pointer" }}
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </button>

            {!isLoading && !isAuthenticated && (
              <>
                <Link to="/login" className="hidden md:flex items-center px-3.5 py-1.5 text-sm transition-all duration-150"
                  style={{ color: "var(--color-txt-3)", border: "1px solid var(--color-border)" }}
                  onMouseEnter={(e) => { const el = e.currentTarget as HTMLElement; el.style.borderColor = "var(--color-border-hi)"; el.style.color = "var(--color-txt-1)"; }}
                  onMouseLeave={(e) => { const el = e.currentTarget as HTMLElement; el.style.borderColor = "var(--color-border)"; el.style.color = "var(--color-txt-3)"; }}
                >
                  {t("landing.navbar.login")}
                </Link>
                <Link to="/register" className="btn-primary text-sm px-4 py-1.5 hidden md:inline-flex">{t("landing.navbar.register")}</Link>
              </>
            )}

            {!isLoading && isAuthenticated && (
              <Link to={user?.role === "assistant" ? "/assistant" : "/dashboard"} className="btn-primary text-sm px-4 py-1.5 hidden md:inline-flex">
                {t("landing.navbar.dashboard")}
              </Link>
            )}

            {/* Mobile hamburger */}
            <button
              className="md:hidden p-2 transition-colors"
              style={{ color: "var(--color-txt-3)", background: "transparent", border: "none", cursor: "pointer" }}
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={t("landing.navbar.menu")}
            >
              <span
                style={{
                  display: "inline-block",
                  transition: "transform 0.25s ease, opacity 0.2s ease",
                  transform: mobileOpen ? "rotate(90deg)" : "rotate(0deg)",
                }}
              >
                {mobileOpen ? <CloseIcon /> : <MenuIcon />}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile backdrop */}
      <div
        className="md:hidden fixed inset-0 z-40"
        style={{
          pointerEvents: mobileOpen ? "auto" : "none",
          background: "rgba(0,0,0,0.55)",
          backdropFilter: "blur(2px)",
          opacity: mobileOpen ? 1 : 0,
          transition: "opacity 0.3s ease",
        }}
        onClick={() => setMobileOpen(false)}
      />

      {/* Mobile drawer */}
      <div
        className="md:hidden fixed top-14 left-0 right-0 z-50"
        style={{
          background: "var(--color-ink-200)",
          borderBottom: "1px solid var(--color-border)",
          boxShadow: "0 20px 40px -8px rgba(0,0,0,0.5)",
          transform: mobileOpen ? "translateY(0)" : "translateY(-8px)",
          opacity: mobileOpen ? 1 : 0,
          pointerEvents: mobileOpen ? "auto" : "none",
          transition: "transform 0.28s cubic-bezier(0.22,1,0.36,1), opacity 0.22s ease",
        }}
      >
        <div className="px-4 py-4 flex flex-col gap-1">
          <div className="text-[10px] font-mono font-bold tracking-widest px-3 py-2" style={{ color: "var(--color-txt-4)" }}>{t("landing.navbar.sections.product")}</div>
          {PRODUCT_ITEMS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 transition-colors"
              style={{ color: "var(--color-txt-2)" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--color-ink-300)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <span style={{ color: "var(--color-primary-300)", opacity: 0.8 }}>{item.icon}</span>
              <span className="text-sm font-medium">{item.label}</span>
            </a>
          ))}

          <div className="my-2" style={{ borderTop: "1px solid var(--color-border)" }} />
          <div className="text-[10px] font-mono font-bold tracking-widest px-3 py-2" style={{ color: "var(--color-txt-4)" }}>{t("landing.navbar.sections.navigation")}</div>
          {[
            { label: t("landing.navbar.pricing"), href: "#pricing", icon: <PricingIcon /> },
            { label: t("landing.navbar.faq"), href: "#faq", icon: <FaqIcon /> },
          ].map((item) => (
            <a key={item.href} href={item.href} onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 text-sm transition-colors"
              style={{ color: "var(--color-txt-2)" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--color-ink-300)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <span style={{ color: "var(--color-primary-300)", opacity: 0.8 }}>{item.icon}</span>
              {item.label}
            </a>
          ))}

          <div className="my-2" style={{ borderTop: "1px solid var(--color-border)" }} />

          {/* Language switcher in mobile menu */}
          <div className="px-3 py-2">
            <div className="text-[10px] font-mono font-bold tracking-widest mb-2" style={{ color: "var(--color-txt-4)" }}>{t("language.label").toUpperCase()}</div>
            <MobileLangTiles />
          </div>

          <div className="my-1" style={{ borderTop: "1px solid var(--color-border)" }} />

          {!isLoading && !isAuthenticated && (
            <div className="flex flex-col gap-2 pt-1 pb-2">
              <Link to="/login" onClick={() => setMobileOpen(false)} className="w-full text-center py-2.5 text-sm font-medium transition-colors"
                style={{ color: "var(--color-txt-2)", border: "1px solid var(--color-border)" }}>
                {t("landing.navbar.login")}
              </Link>
              <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full justify-center py-2.5">
                {t("landing.navbar.register")}
              </Link>
            </div>
          )}

          {!isLoading && isAuthenticated && (
            <Link to={user?.role === "assistant" ? "/assistant" : "/dashboard"} onClick={() => setMobileOpen(false)} className="btn-primary w-full justify-center py-2.5 mt-1 mb-2">
              {t("landing.navbar.dashboard")}
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
