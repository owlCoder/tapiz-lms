// components/landing/Navbar.tsx
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { LogoMark } from "../../../shared/components/icons";
import { useTheme } from "../../../shared/hooks/useTheme";

declare const __APP_VERSION__: string;
const APP_VERSION = __APP_VERSION__;

export function Navbar() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { theme, setTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <header
      className="landing-nav fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={scrolled ? { background: "var(--color-ink-200)", borderBottom: "1px solid var(--color-border)", backdropFilter: "blur(8px)" } : {}}
    >
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between ">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <LogoMark size={32}  />
          <span className="font-bold text-lg tracking-tight" style={{ color: "var(--color-txt-1)" }}>Tapiz LMS</span>
          <span className="hidden md:block text-[10px] font-semibold px-2 py-0.5 bg-[rgba(94,231,255,0.12)] text-primary-300 border border-[rgba(94,231,255,0.28)]">
            {APP_VERSION}
          </span>
        </div>

        {/* Center nav links */}
        <nav className="hidden md:flex items-center gap-1">
          {[
            { label: "Funkcionalnosti", href: "#features" },
            { label: "Planovi", href: "#pricing" },
            { label: "FAQ", href: "#faq" },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="px-3 py-1.5 text-sm transition-colors duration-150 hover:text-primary-300"
              style={{ color: "var(--color-txt-3)" }}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right actions */}
        <nav className="flex items-center gap-2">
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            title={theme === "dark" ? "Svetla tema" : "Tamna tema"}
            className="flex cursor-pointer border-none bg-transparent p-1.5 transition-colors"
            style={{ color: "var(--color-txt-3)" }}
          >
            {theme === "dark" ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5"/>
                <line x1="12" y1="1" x2="12" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="23"/>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1" y1="12" x2="3" y2="12"/>
                <line x1="21" y1="12" x2="23" y2="12"/>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
              </svg>
            )}
          </button>
          {!isLoading && !isAuthenticated && (
            <>
              <Link
                to="/login"
                className="hidden md:block btn-secondary gap-2 text-sm"
              >
                Prijava
              </Link>
              <Link
                to="/register"
                className="btn-primary text-sm"
              >
                Registracija
              </Link>
            </>
          )}
          {!isLoading && isAuthenticated && (
            <span className="text-sm" style={{ color: "var(--color-txt-1)" }}>
              Dobrodošli,{" "}
              <span className="font-medium pr-1">
                {user?.firstName} {user?.lastName}
              </span>
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
