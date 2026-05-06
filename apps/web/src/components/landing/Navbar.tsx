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
          ? "bg-black/20 backdrop-blur-lg"
          : ""
        }`}
    >
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between ">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <LogoMark size={28} bgFill="#185FA5" bgOpacity={1} />
          <span className="text-white font-bold text-lg tracking-tight">Tapiz</span>
          <span className="text-[10px] font-semibold tracking-wide px-2 py-0.5 rounded-full bg-[rgba(55,138,221,0.15)] text-[#85B7EB] border border-[rgba(55,138,221,0.25)]">
            {APP_VERSION}
          </span>
        </div>

        {/* Nav links */}
        <nav className="flex items-center gap-2">
          {!isLoading && !isAuthenticated && (
            <>
              <Link
                to="/login"
                className="text-white/70 hover:text-white text-sm px-3.5 py-1.5 rounded-lg border border-white/10 hover:border-white/20 transition-all duration-150"
              >
                Prijava
              </Link>
              <Link
                to="/register"
                className="text-white text-sm font-semibold px-4 py-1.5 rounded-lg bg-linear-to-br from-[#378ADD] to-[#185FA5] shadow-[0_2px_12px_rgba(55,138,221,0.35)] hover:shadow-[0_4px_18px_rgba(55,138,221,0.5)] hover:-translate-y-px transition-all duration-150"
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
