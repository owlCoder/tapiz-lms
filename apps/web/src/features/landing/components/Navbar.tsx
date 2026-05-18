import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { LogoMark } from "../../../shared/components/icons";
import { useTheme } from "../../../shared/hooks/useTheme";

declare const __APP_VERSION__: string;
const APP_VERSION = __APP_VERSION__;

const PRODUCT_ITEMS = [
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.5" fill="none" />
        <rect x="5.5" y="5.5" width="2" height="2" rx=".4" fill="currentColor" stroke="none" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" fill="none" />
        <rect x="16.5" y="5.5" width="2" height="2" rx=".4" fill="currentColor" stroke="none" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" fill="none" />
        <rect x="5.5" y="16.5" width="2" height="2" rx=".4" fill="currentColor" stroke="none" />
        <polyline points="14,16 16,18 20,13" />
      </svg>
    ),
    label: "QR Prisustvo",
    desc: "Evidencija za 2 sekunde, rolling kod",
    href: "#features",
  },
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" fill="none" />
        <path d="M3 9h18M3 14h18M9 9v9M15 9v9" strokeWidth="1.3" />
      </svg>
    ),
    label: "Bodovne tabele",
    desc: "Auto-scoring, CSV/PDF export",
    href: "#features",
  },
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 3v18h18" /><path d="M7 16l4-5 4 3 5-6" />
      </svg>
    ),
    label: "Analitika",
    desc: "Trendovi i napredak u realnom vremenu",
    href: "#features",
  },
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2L4 6v6c0 5.25 3.5 9.74 8 11 4.5-1.26 8-5.75 8-11V6L12 2Z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
    label: "Bezbednost",
    desc: "2FA, TOTP, audit log",
    href: "#features",
  },
];

function ProductDropdown({ open }: { open: boolean }) {
  return (
    <div
      className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-72 overflow-hidden transition-all duration-200"
      style={{
        background: "var(--color-ink-200)",
        border: "1px solid var(--color-border)",
        boxShadow: "0 16px 48px -8px rgba(0,0,0,0.4)",
        opacity: open ? 1 : 0,
        transform: `translateX(-50%) translateY(${open ? 0 : -8}px)`,
        pointerEvents: open ? "auto" : "none",
      }}
    >
      {/* Top accent line */}
      <div className="h-px w-full" style={{ background: "linear-gradient(90deg, transparent, var(--color-primary-300), transparent)" }} />
      <div className="p-2">
        {PRODUCT_ITEMS.map((item) => (
          <a
            key={item.label}
            href={item.href}
            className="flex items-start gap-3 px-3 py-2.5 transition-colors duration-150 group"
            style={{ color: "var(--color-txt-2)" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--color-ink-300)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <span className="mt-0.5 shrink-0 text-primary-300 opacity-70 group-hover:opacity-100 transition-opacity">{item.icon}</span>
            <div>
              <div className="text-sm font-semibold leading-none mb-1" style={{ color: "var(--color-txt-1)" }}>{item.label}</div>
              <div className="text-[11px]" style={{ color: "var(--color-txt-4)" }}>{item.desc}</div>
            </div>
          </a>
        ))}
      </div>
      <div className="px-5 py-3 flex items-center justify-between" style={{ borderTop: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}>
        <span className="text-[11px] font-mono" style={{ color: "var(--color-txt-4)" }}>v{APP_VERSION} · BETA</span>
        <a href="#pricing" className="text-[11px] font-semibold" style={{ color: "var(--color-primary-300)" }}>Pogledaj planove →</a>
      </div>
    </div>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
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

export function Navbar() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { theme, setTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [productOpen, setProductOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProductOpen(false);
      }
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  return (
    <header
      className="landing-nav fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={scrolled
        ? { background: "color-mix(in srgb, var(--color-ink-200) 85%, transparent)", borderBottom: "1px solid var(--color-border)", backdropFilter: "blur(12px)" }
        : { borderBottom: "1px solid transparent" }
      }
    >
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">

        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <LogoMark size={28} className="bg-primary-900 text-white" />
          <span className="font-display font-bold text-base tracking-tight" style={{ color: "var(--color-txt-1)" }}>Tapiz LMS</span>
        </Link>

        {/* Center nav */}
        <nav className="hidden md:flex items-center gap-0.5">

          {/* Proizvod dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setProductOpen((v) => !v)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-sm transition-colors duration-150 rounded-none"
              style={{ color: productOpen ? "var(--color-txt-1)" : "var(--color-txt-3)", background: productOpen ? "var(--color-ink-300)" : "transparent" }}
            >
              Proizvod <ChevronIcon open={productOpen} />
            </button>
            <ProductDropdown open={productOpen} />
          </div>

          {[
            { label: "Planovi", href: "#pricing" },
            { label: "FAQ", href: "#faq" },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="px-3.5 py-2 text-sm transition-colors duration-150 hover:text-txt-1"
              style={{ color: "var(--color-txt-3)" }}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-2">

          {/* Theme toggle */}
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            title={theme === "dark" ? "Svetla tema" : "Tamna tema"}
            className="p-2 transition-colors duration-150 hover:text-txt-1"
            style={{ color: "var(--color-txt-4)", background: "transparent", border: "none", cursor: "pointer" }}
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>

          {/* Version badge */}
          <span className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono"
            style={{ color: "var(--color-primary-300)", background: "color-mix(in srgb, var(--color-primary-300) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--color-primary-300) 20%, transparent)" }}>
            <span className="w-1.5 h-1.5 rounded-full bg-good animate-pulse" />
            BETA · v{APP_VERSION}
          </span>

          {!isLoading && !isAuthenticated && (
            <>
              <Link to="/login" className="hidden md:flex items-center px-3.5 py-1.5 text-sm transition-colors duration-150"
                style={{ color: "var(--color-txt-3)", border: "1px solid var(--color-border)" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--color-border-hi)"; (e.currentTarget as HTMLElement).style.color = "var(--color-txt-1)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--color-border)"; (e.currentTarget as HTMLElement).style.color = "var(--color-txt-3)"; }}
              >
                Prijava
              </Link>
              <Link to="/register" className="btn-primary text-sm px-4 py-1.5">
                Registracija
              </Link>
            </>
          )}

          {!isLoading && isAuthenticated && (
            <Link
              to={user?.role === "assistant" ? "/assistant" : "/dashboard"}
              className="btn-primary text-sm px-4 py-1.5"
            >
              Dashboard →
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
