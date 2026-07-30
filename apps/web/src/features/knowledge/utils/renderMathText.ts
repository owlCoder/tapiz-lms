import katex from "katex";
import DOMPurify, { type Config as DOMPurifyConfig } from "dompurify";

/**
 * Renders question text that may contain LaTeX math (#44).
 *
 * ── Why the text is not just handed to KaTeX ────────────────────────────────────────────────────
 * Question text is prose with math *in* it ("Izračunaj $\int_0^1 x^2 dx$ i objasni postupak"), not a
 * formula. So the string is split on delimiters, only the math spans go through KaTeX, and the prose
 * between them is HTML-escaped and passed through untouched. Rendering the whole string as math
 * would turn every ordinary question into a red error node.
 *
 * ── Delimiters ─────────────────────────────────────────────────────────────────────────────────
 * `$$…$$` is display math (centred, its own block) and `$…$` is inline. `\(…\)` / `\[…\]` are
 * deliberately NOT supported: a single syntax is easier to teach in a help string than four, and
 * backslash-paren is the form most likely to appear by accident in prose about programming.
 *
 * A lone `$` is left alone. Currency ("cena je 500$") is far more common in this product than an
 * unclosed formula, so an unpaired delimiter must render as itself rather than eating the rest of
 * the question.
 *
 * ── Trust ──────────────────────────────────────────────────────────────────────────────────────
 * The author is an assistant and the reader is a student, so this is untrusted input on a path that
 * one role writes and another reads. Two independent layers, because neither is sufficient alone:
 *
 *   1. `trust: false` makes KaTeX refuse the commands that emit real HTML — `\href`, `\url`,
 *      `\includegraphics`, `\htmlClass`, `\htmlData`. Verified: each renders as an inert red error
 *      node instead of a link or an image.
 *   2. DOMPurify then sanitizes KaTeX's output before it reaches `dangerouslySetInnerHTML`.
 *
 * Layer 2 matters even though layer 1 already refused, because a refused command still echoes its
 * own source into the MathML `<annotation>` element. `\href{javascript:alert(1)}{x}` therefore
 * leaves the literal string `javascript:alert(1)` in the markup — as inert text, with no anchor and
 * no attribute to fire it. Verified there is no `<a href>`, `<script>`, `<img>` or `on*=` handler in
 * the sanitized output for any of those five commands. Layer 2 is what keeps that true if a future
 * KaTeX version widens what `trust: false` permits.
 *
 * `strict: "ignore"` keeps a questionable-but-parseable construct rendering instead of becoming a
 * warning node; `throwOnError: false` means a typo in a formula degrades to a red inline error while
 * the rest of the question still renders, rather than throwing during a live exam attempt.
 */

/** KaTeX options. Frozen and shared so no call site can silently relax `trust`. */
const KATEX_OPTIONS: katex.KatexOptions = {
  throwOnError: false,
  strict: "ignore",
  trust: false,
  output: "htmlAndMathml",
};

/**
 * DOMPurify needs the MathML and SVG profiles: KaTeX emits `<math>` for accessibility and `<svg>`
 * for stretchy delimiters, and the default HTML-only profile would strip both, leaving visually
 * broken formulas.
 */
const PURIFY_CONFIG: DOMPurifyConfig = {
  USE_PROFILES: { html: true, mathMl: true, svg: true },
};

/** `$$…$$` first so display math is not mistaken for two adjacent inline spans. */
const MATH_PATTERN = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** True when the text contains at least one complete math span, so callers can skip the work. */
export function hasMath(text: string): boolean {
  MATH_PATTERN.lastIndex = 0;
  return MATH_PATTERN.test(text);
}

/**
 * Returns sanitized HTML with math spans rendered and everything else escaped.
 *
 * The result is intended for `dangerouslySetInnerHTML`, which is why every branch either escapes its
 * input or runs it through DOMPurify — there is no path here that returns raw author text.
 */
export function renderMathText(text: string): string {
  if (!text) return "";

  let out = "";
  let lastIndex = 0;
  MATH_PATTERN.lastIndex = 0;

  for (let match = MATH_PATTERN.exec(text); match !== null; match = MATH_PATTERN.exec(text)) {
    const [full, displayBody, inlineBody] = match;
    const body = displayBody ?? inlineBody;
    // Prose since the previous formula is escaped, never rendered.
    out += escapeHtml(text.slice(lastIndex, match.index));

    // `$$ $$` / `$ $` with nothing inside is not math; emit it as the literal text it looks like.
    if (body === undefined || body.trim() === "") {
      out += escapeHtml(full);
    } else {
      const isDisplay = displayBody !== undefined;
      out += DOMPurify.sanitize(
        katex.renderToString(body, { ...KATEX_OPTIONS, displayMode: isDisplay }),
        PURIFY_CONFIG,
      );
    }
    lastIndex = match.index + full.length;
  }

  out += escapeHtml(text.slice(lastIndex));
  return out;
}
