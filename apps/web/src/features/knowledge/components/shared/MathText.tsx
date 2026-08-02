import { useMemo } from "react";
import "katex/dist/katex.min.css";
import "../../../../css/math.css";
import { hasMath, renderMathText } from "../../utils/renderMathText";

interface MathTextProps {
  /** Raw author text, possibly containing `$…$` or `$$…$$` spans. */
  text: string;
  /** Applied to the wrapper in both branches so callers keep one styling contract. */
  className?: string;
  /** Element to render as. Defaults to `span` so it can sit inside a `<p>` without invalid nesting. */
  as?: "span" | "div" | "p";
}

/**
 * Renders question text with any LaTeX math typeset (#44).
 *
 * Falls back to a plain text node when the string contains no math at all, which is the overwhelming
 * majority of questions: that keeps `dangerouslySetInnerHTML` off the common path entirely, so the
 * only text that can reach the HTML branch is text an author explicitly marked up as a formula.
 * `renderMathText` sanitizes that branch — see its docblock for the two-layer reasoning.
 *
 * Memoised on `text` because the quiz attempt runner re-renders this on every option toggle and
 * KaTeX parsing is not free.
 */
export function MathText({ text, className, as = "span" }: MathTextProps) {
  const Tag = as;
  const html = useMemo(() => (hasMath(text) ? renderMathText(text) : null), [text]);

  if (html === null) return <Tag className={className}>{text}</Tag>;

  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
