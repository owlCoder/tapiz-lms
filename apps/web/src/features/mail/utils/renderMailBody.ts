import DOMPurify from "dompurify";

const URL_PATTERN = /((?:https?:\/\/|www\.)[^\s<>"']+)/gi;
// Sentence punctuation that commonly trails a URL in prose and is never part of the URL itself
// (e.g. "see http://example.com." or "(http://example.com)") - stripped off the greedy match's
// tail rather than added to the exclusion class, since a trailing paren IS valid mid-URL (e.g.
// Wikipedia links) and should only be dropped when it's unbalanced (no matching opening paren).
const TRAILING_PUNCTUATION = /[).,;:!?]+$/;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function stripTrailingPunctuation(url: string): string {
  let trimmed = url;
  let match: RegExpExecArray | null;
  while ((match = TRAILING_PUNCTUATION.exec(trimmed))) {
    const trailing = match[0];
    // A trailing ")" is part of the URL if it balances an opening "(" earlier in it.
    if (trailing.endsWith(")") && (trimmed.match(/\(/g)?.length ?? 0) > (trimmed.match(/\)/g)?.length ?? 0) - 1) {
      break;
    }
    trimmed = trimmed.slice(0, -trailing.length);
  }
  return trimmed;
}

/** Turns bare URLs in plain text into clickable, `noopener` anchor tags. Input must not already contain HTML. */
export function linkifyPlainText(text: string): string {
  return escapeHtml(text).replace(URL_PATTERN, (match) => {
    const url = stripTrailingPunctuation(match);
    const trailing = match.slice(url.length);
    const href = url.startsWith("www.") ? `https://${url}` : url;
    return `<a href="${href}" target="_blank" rel="noopener noreferrer">${url}</a>${trailing}`;
  });
}

// Every anchor DOMPurify keeps gets forced to open safely in a new tab - email HTML is
// untrusted and can otherwise override target/rel to escape the sandboxing below.
DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName === "A") {
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener noreferrer");
  }
});

/** Sanitizes untrusted email HTML for `dangerouslySetInnerHTML`. Strips scripts/handlers/forms; keeps layout tags. */
export function sanitizeMailHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ADD_ATTR: ["target"],
    FORBID_TAGS: ["style", "form", "input", "button", "iframe", "object", "embed"],
  });
}
