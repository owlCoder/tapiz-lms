// components/landing/Navbar.tsx
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { LogoMark } from "../icons";

declare const __APP_VERSION__: string;
const APP_VERSION = __APP_VERSION__;

export function Navbar() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled
          ? "bg-black/40 backdrop-blur-lg border-b border-white/10"
          : ""
        }`}
    >
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between ">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <LogoMark size={28} bgFill="#5ee7ff" bgOpacity={1} />
          <span className="text-white font-bold text-lg tracking-tight">Tapiz</span>
          <span className="text-[10px] font-semibold px-2 py-0.5 bg-[rgba(94,231,255,0.12)] text-[var(--color-primary-300)] border border-[rgba(94,231,255,0.28)]">
            {APP_VERSION}
          </span>
        </div>

        {/* Nav links */}
        <nav className="flex items-center gap-2">
          {!isLoading && !isAuthenticated && (
            <>
              <Link
                to="/login"
                className="text-white/70 hover:text-white text-sm px-3.5 py-1.5 border border-white/10 hover:border-primary-300 transition-all duration-150"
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
            <span className="text-white text-sm">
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
