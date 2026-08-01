import type { ReactNode } from "react";
import { EmptyStateGlyph, type EmptyStateGlyphName } from "@tapizlabs/ui";

interface ThemedSplitEmptyStateProps {
  icon: ReactNode;
  glyph?: EmptyStateGlyphName;
  title: string;
  description: string;
  action?: ReactNode;
  aside: ReactNode;
}

/**
 * Compatibility wrapper for the canonical DS split empty state.
 * Keep this centralized until the matching @tapizlabs/ui release is consumed.
 */
export function ThemedSplitEmptyState({
  icon,
  glyph = "empty",
  title,
  description,
  action,
  aside,
}: ThemedSplitEmptyStateProps) {
  return (
    <section className="relative isolate grid min-h-96 grid-cols-1 overflow-hidden rounded-2xl border border-border/60 bg-ink-200/80 shadow-sm lg:grid-cols-[minmax(0,1.45fr)_minmax(20rem,0.75fr)]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden text-primary-300">
        <span className="absolute -left-10 -top-12 size-36 -rotate-12 opacity-[0.075] [&_svg]:size-full [&_svg]:stroke-[0.8]">{icon}</span>
        <span className="absolute -bottom-12 left-[48%] size-32 rotate-12 opacity-[0.055] [&_svg]:size-full [&_svg]:stroke-[0.8]">{icon}</span>
        <span className="absolute -right-9 -top-10 size-32 rotate-12 opacity-[0.065] [&_svg]:size-full [&_svg]:stroke-[0.8]">{icon}</span>
      </div>

      <div className="flex flex-col items-center justify-center px-7 py-14 text-center">
        <span className="mb-4 flex items-center justify-center text-primary-300">
          <EmptyStateGlyph name={glyph} size={88} />
        </span>
        <h2 className="font-display text-lg font-semibold text-txt-1">{title}</h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-txt-3">{description}</p>
        {action ? <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div> : null}
      </div>

      <aside className="flex flex-col justify-center border-t border-border/55 bg-ink-100/28 p-5 text-left lg:border-l lg:border-t-0">
        {aside}
      </aside>
    </section>
  );
}
