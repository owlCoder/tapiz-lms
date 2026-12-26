import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { EcosystemLogoMark } from "./EcosystemLogoMark";
import { PoweredBy } from "./PoweredBy";

interface PublicPageShellProps {
  children: ReactNode;
}

/** Shared shell for no-auth public pages (shared materials, forms, flashcard sets): LMS header link + ambient glow background in the brand palette. */
export function PublicPageShell({ children }: PublicPageShellProps) {
  return (
    <div
      className="relative min-h-screen overflow-x-clip text-txt-1"
      style={{
        background:
          "radial-gradient(circle at 10% -10%, color-mix(in srgb, var(--color-primary-300) 30%, transparent), transparent 40rem)," +
          "radial-gradient(circle at 90% 0%, color-mix(in srgb, var(--color-signal-400) 24%, transparent), transparent 34rem)," +
          "radial-gradient(circle at 50% 110%, color-mix(in srgb, var(--color-primary-300) 20%, transparent), transparent 44rem)," +
          "var(--color-ink-100)",
      }}
    >
      <header className="relative flex items-center gap-2 border-b border-border bg-ink-200 px-6 py-4">
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-0.75"
          style={{ background: "linear-gradient(90deg, var(--color-primary-300), var(--color-signal-400))" }}
        />
        <Link to="/" className="flex items-center gap-2">
          <EcosystemLogoMark variant="lms" size={22} tone="mono" />
          <span className="text-sm font-semibold text-txt-1">Tapiz LMS</span>
        </Link>
      </header>

      {children}

      <footer className="relative flex justify-center px-6 py-5 text-xs text-txt-2">
        <PoweredBy />
      </footer>
    </div>
  );
}
