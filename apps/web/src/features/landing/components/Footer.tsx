// components/landing/Footer.tsx
import { Link } from "react-router-dom";
import { LogoMark } from "../../../shared/components/icons";

export function Footer() {
  return (
    <footer style={{ background: "var(--color-ink-200)", borderTop: "1px solid var(--color-border)" }} className="py-8 px-6">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <LogoMark size={24} />
          <span className="text-sm font-medium" style={{ color: "var(--color-primary-300)" }}>
            Tapiz LMS · Tapiz Labs &copy; {new Date().getFullYear()} · Sva prava zadržana.
          </span>
        </div>
        <div className="flex gap-6">
          {(
            [
              ["Funkcionalnosti", "#features"],
              ["Za koga", "#roles"],
            ] as [string, string][]
          ).map(([label, to]) =>
            to.startsWith("#") ? (
              <a
                key={to}
                href={to}
                className="text-sm transition-colors duration-150"
                style={{ color: "var(--color-txt-3)" }}
              >
                {label}
              </a>
            ) : (
              <Link
                key={to}
                to={to}
                className="text-sm transition-colors duration-150"
                style={{ color: "var(--color-txt-3)" }}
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