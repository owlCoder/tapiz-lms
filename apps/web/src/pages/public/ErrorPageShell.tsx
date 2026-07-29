import type { ReactNode } from "react";
import { useApplySkin } from "../../shared/hooks/useApplySkin";

interface ErrorPageShellProps {
  /** Large status code rendered with the brand gradient; omit for icon-led pages (e.g. update prompt). */
  code?: string;
  icon?: ReactNode;
  title: string;
  subtitle: string;
  tag: string;
  actions: ReactNode;
}

/** Shared full-screen shell for 403/404/500 pages - 2.0 language: soft canvas, gradient code, pastel chip.
 *  Applies the user's chosen skin (not just the default Ink brand) since these
 *  screens interrupt an already-logged-in, already-themed session. */
export function ErrorPageShell({ code, icon, title, subtitle, tag, actions }: ErrorPageShellProps) {
  useApplySkin();

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center overflow-hidden bg-ink-100 px-6">
      {/* Soft brand glow behind the content */}
      <div
        className="pointer-events-none absolute left-1/2 top-[18%] h-60 w-120 -translate-x-1/2"
        style={{
          background:
            "radial-gradient(ellipse at center, color-mix(in srgb, var(--color-primary-300) 8%, transparent) 0%, transparent 70%)",
        }}
      />

      {/* Thematic edge graphics derived from the page icon - subtle outline copies
          near the corners, never behind the text, token-colored so every skin stays valid. */}
      {icon && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden text-primary-300">
          <span className="absolute -left-10 top-[12%] h-32 w-32 -rotate-12 opacity-[0.06] [&_svg]:h-full [&_svg]:w-full [&_svg]:stroke-[0.6]">{icon}</span>
          <span className="absolute -right-12 bottom-[14%] h-40 w-40 rotate-12 opacity-[0.05] [&_svg]:h-full [&_svg]:w-full [&_svg]:stroke-[0.6]">{icon}</span>
        </div>
      )}

      <div className="relative z-10 flex w-full max-w-sm animate-fade-in-up flex-col items-center gap-6 text-center">
        {code ? (
          <div
            className="font-display font-extrabold leading-none tracking-tight bg-clip-text text-transparent"
            style={{
              fontSize: "clamp(4.5rem, 16vw, 7.5rem)",
              backgroundImage: "linear-gradient(94deg, var(--color-signal-500) 8%, var(--color-signal-400) 45%, var(--color-primary-300) 96%)",
            }}
          >
            {code}
          </div>
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-primary-300/20 bg-tint-lavender text-primary-300 shadow-[0_16px_42px_rgba(0,0,0,0.06)]">
            {icon}
          </span>
        )}

        <div className="flex flex-col gap-1.5">
          <p className="text-lg font-semibold text-txt-1">{title}</p>
          <p className="text-xs-plus leading-relaxed text-txt-3">{subtitle}</p>
        </div>

        <div className="rounded-full border border-primary-300/20 bg-tint-lavender px-3 py-1 text-2xs font-semibold text-primary-300">
          Tapiz LMS · {tag}
        </div>

        <div className="flex w-full gap-3">{actions}</div>
      </div>
    </div>
  );
}
