// components/landing/Footer.tsx
import { Link } from "react-router-dom";
import { LogoMark } from "../icons";

export function Footer() {
  return (
    <footer className="bg-[#020810] py-8 px-6 border-t border-white/10">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <LogoMark size={20} bgFill="#185FA5" bgOpacity={1} />
          <span className="text-sm text-white/40 font-medium">
            Tapiz · &copy; Tapiz Labs {new Date().getFullYear()} · Sva prava zadržana.
          </span>
        </div>
        <div className="flex gap-6">
          {(
            [
              ["Funkcionalnosti", "#features"],
              ["Za koga", "#roles"],
              ["Prijava", "/login"],
              ["Registracija", "/register"],
            ] as [string, string][]
          ).map(([label, to]) =>
            to.startsWith("#") ? (
              <a
                key={to}
                href={to}
                className="text-sm text-white/30 hover:text-white/60 transition-colors duration-150"
              >
                {label}
              </a>
            ) : (
              <Link
                key={to}
                to={to}
                className="text-sm text-white/30 hover:text-white/60 transition-colors duration-150"
              >
                {label}
              </Link>
            )
          )}
        </div>
      </div>
    </footer>
  );
}
