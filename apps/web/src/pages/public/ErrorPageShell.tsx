import type { ReactNode } from "react";
import { PoweredBy } from "../../shared/components/ui/PoweredBy";

interface ErrorPageShellProps {
  /** Large status code rendered with the ink gradient; omit for icon-led pages (e.g. update prompt). */
  code?: string;
  icon?: ReactNode;
  title: string;
  subtitle: string;
  tag: string;
  actions: ReactNode;
}

/** Shared full-screen shell for 403/404/500 pages - 2.0 language: soft canvas, ink-gradient code, pastel chip.
 */
export function ErrorPageShell({ code, icon, title, subtitle, tag, actions }: ErrorPageShellProps) {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center overflow-hidden bg-ink-100 px-6">
      {/* Soft brand glow behind the content */}
      <div
        className="pointer-events-none absolute left-1/2 top-[18%] h-60 w-120 -translate-x-1/2"
        style={{
          background:
            "radial-gradient(ellipse at center, color-mix(in srgb, var(--color-txt-1) 5%, transparent) 0%, transparent 70%)",
        }}
      />

      {/* Thematic edge graphics derived from the page icon - subtle outline copies
          near the corners, never behind the text, token-colored so every skin stays valid. */}
      {icon && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <span className="absolute -left-10 top-[12%] h-32 w-32 -rotate-12 tapiz-glyph [&_svg]:h-full [&_svg]:w-full [&_svg]:stroke-[0.6]">{icon}</span>
          <span className="absolute -right-12 bottom-[14%] h-40 w-40 rotate-12 tapiz-glyph-soft [&_svg]:h-full [&_svg]:w-full [&_svg]:stroke-[0.6]">{icon}</span>
        </div>
      )}

      <div className="relative z-10 flex w-full max-w-sm animate-fade-in-up flex-col items-center gap-6 text-center">
        {code ? (
          <div
            className="font-display font-extrabold leading-none tracking-tight bg-clip-text text-transparent"
            style={{
              fontSize: "clamp(4.5rem, 16vw, 7.5rem)",
              backgroundImage: "linear-gradient(180deg, var(--color-txt-1) 20%, var(--color-txt-4) 100%)",
            }}
          >
            {code}
          </div>
        ) : (
          <span className="tapiz-icon-tile h-16 w-16 rounded-2xl shadow-(--tapiz-card-shadow)">
            {icon}
          </span>
        )}

        <div className="flex flex-col gap-1.5">
          <p className="text-lg font-semibold text-txt-1">{title}</p>
          <p className="text-xs-plus leading-relaxed text-txt-3">{subtitle}</p>
        </div>

        <div className="rounded-full border border-(--tapiz-card-border) bg-(--tapiz-bg-surface-muted) px-3 py-1 text-2xs font-semibold text-txt-2">
          Tapiz LMS · {tag}
        </div>

        <div className="flex w-full gap-3">{actions}</div>
      </div>

      <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center text-xs text-txt-2">
        <PoweredBy />
      </div>
    </div>
  );
}
