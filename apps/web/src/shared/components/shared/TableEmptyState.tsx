import type { ReactNode } from "react";
import { EmptyStateGlyph, type EmptyStateGlyphName } from "@tapizlabs/ui";

interface Props {
  /** Primary line. Named `message` for the existing call sites that pass only this. */
  message: string;
  /** Optional supporting line under the message. */
  description?: string;
  /** Optional primary action, e.g. the same button the page header offers. */
  action?: ReactNode;
  /** Domain glyph for intentional contexts; generic list/table states keep the neutral mark. */
  glyph?: EmptyStateGlyphName;
  /**
   * `compact` suits a row inside an existing table; `default` gives the glyph
   * room to read as an illustration rather than a small icon.
   */
  size?: "compact" | "default";
  /**
   * Draws the card behind the state, which is the default because most call
   * sites sit directly on the page background where an unbounded glyph reads as
   * floating. Turn it off only where a surface already wraps this - inside a
   * `<td>`, a `Surface`, or an existing bordered panel - so the two do not nest.
   */
  surface?: boolean;
  className?: string;
}

/**
 * The single empty state for list/table regions across the app.
 *
 * Always draws the house `empty` mark: the glyph is deliberately not
 * configurable, because a per-domain icon per region is exactly the drift this
 * component exists to prevent. Text carries the domain, the mark stays constant.
 *
 * Only for "there is genuinely nothing here" — never for loading. While a query
 * is in flight the list length is unknown, so rendering "No students" would
 * state something false and then swap it for rows; `PageLoadingState` owns the
 * wait and is the only thing that should render during one.
 */
export function TableEmptyState({
  message,
  description,
  action,
  glyph = "empty",
  size = "default",
  surface = true,
  className,
}: Props) {
  const isCompact = size === "compact";
  const padding = isCompact ? "py-8" : "py-14";
  const surfaceClass = surface
    ? "rounded-2xl border border-border/60 bg-ink-200/80 shadow-sm"
    : "";

  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${padding} ${surfaceClass} ${className ?? ""}`
        .replace(/\s+/g, " ")
        .trim()}
    >
      {/* Bare glyph, no tile: the surface above already bounds this state, and a
          bordered square behind the mark read as a second nested one. */}
      <div className="mb-3 flex items-center justify-center text-primary-300">
        <EmptyStateGlyph name={glyph} size={isCompact ? 60 : 72} />
      </div>
      <p
        className={
          isCompact
            ? "text-sm text-txt-2"
            : "font-display text-base font-semibold text-txt-1"
        }
      >
        {message}
      </p>
      {description ? (
        <p className="mt-2 max-w-md text-sm leading-relaxed text-txt-3">{description}</p>
      ) : null}
      {action ? <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}
