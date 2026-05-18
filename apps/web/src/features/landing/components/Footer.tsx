import { Link } from "react-router-dom";
import { LogoMark } from "../../../shared/components/icons";

declare const __APP_VERSION__: string;
const APP_VERSION = __APP_VERSION__;

const NAV = [
  {
    heading: "Proizvod",
    links: [
      { label: "Funkcionalnosti", href: "#features" },
      { label: "Planovi", href: "#pricing" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    heading: "Pristup",
    links: [
      { label: "Prijava", to: "/login" },
      { label: "Registracija", to: "/register" },
      { label: "Zaboravljena lozinka", to: "/forgot-password" },
    ],
  },
  {
    heading: "Sistem",
    links: [
      { label: "Status · Operational", href: "#" },
      { label: `Verzija ${APP_VERSION}`, href: "#" },
    ],
  },
];

export function Footer() {
  return (
    <footer style={{ background: "var(--color-ink-200)", borderTop: "1px solid var(--color-border)" }}>
      <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-10">

        {/* Brand col */}
        <div className="max-w-xs">
          <div className="flex items-center gap-2.5 mb-4">
            <LogoMark size={28} className="text-white bg-primary-900" />
            <span className="font-display font-bold text-base tracking-tight" style={{ color: "var(--color-txt-1)" }}>Tapiz LMS</span>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: "var(--color-txt-4)", fontFamily: "var(--font-mono)" }}>
            Digitalna evidencija prisustva i bodova za obrazovne institucije. Brzo, precizno, bezbedno.
          </p>
          <div className="flex items-center gap-2 mt-5">
            <span className="w-1.5 h-1.5 rounded-full bg-good animate-pulse" />
            <span className="text-[10px] font-mono tracking-widest" style={{ color: "var(--color-txt-4)" }}>STATUS · OPERATIONAL</span>
          </div>
        </div>

        {/* Nav cols */}
        <div className="grid grid-cols-3 gap-10">
          {NAV.map((col) => (
            <div key={col.heading}>
              <div className="text-[10px] font-bold tracking-widest uppercase mb-4" style={{ color: "var(--color-txt-4)", fontFamily: "var(--font-mono)" }}>
                {col.heading}
              </div>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {"to" in link ? (
                      <Link to={link.to!} className="text-sm transition-colors duration-150 hover:text-primary-300"
                        style={{ color: "var(--color-txt-3)" }}>
                        {link.label}
                      </Link>
                    ) : (
                      <a href={link.href} className="text-sm transition-colors duration-150 hover:text-primary-300"
                        style={{ color: "var(--color-txt-3)" }}>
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
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <span className="text-[10px] font-mono tracking-widest" style={{ color: "var(--color-txt-4)" }}>
            © {new Date().getFullYear()} TAPIZ LABS · SVA PRAVA ZADRŽANA
          </span>
          <span className="text-[10px] font-mono tracking-widest" style={{ color: "var(--color-txt-4)" }}>
            ENCRYPTED · TLS 1.3
          </span>
        </div>
      </div>
    </footer>
  );
}
