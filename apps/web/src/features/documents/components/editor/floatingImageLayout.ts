/**
 * Resolves a floating image's current page and in-page vertical offset from its stored `flowY`
 * (an absolute pixel offset from the top of `.tapiz-doc-flow`, in the same coordinate space
 * `DocumentEditorTiptap`'s `applyPageBreaks` measures via `offsetTop`).
 *
 * Deliberately NOT a stored page index: `pageGuideTops` is recomputed live every time the document
 * reflows (see `applyPageBreaks`), so a page index would go stale the moment content earlier in the
 * doc grows or shrinks. Comparing the flow-relative offset against the live boundary array instead
 * makes the image self-correcting the same way a hard page break already is — "which page" is
 * always derived, never persisted.
 */
export function resolveFloatingImagePosition(
  flowY: number,
  pageGuideTops: number[],
  contentPx: number,
): { page: number; topWithinPage: number } {
  let page = 1;
  for (const boundary of pageGuideTops) {
    if (boundary <= flowY) page += 1;
    else break;
  }
  const pageStart = page === 1 ? 0 : pageGuideTops[page - 2];
  const topWithinPage = flowY - pageStart;
  return { page, topWithinPage: Math.min(Math.max(topWithinPage, 0), contentPx) };
}

/** Inverse of `resolveFloatingImagePosition`: converts a page-relative top back to `flowY`. */
export function toFlowY(page: number, topWithinPage: number, pageGuideTops: number[]): number {
  const pageStart = page === 1 ? 0 : pageGuideTops[page - 2];
  return pageStart + topWithinPage;
}
