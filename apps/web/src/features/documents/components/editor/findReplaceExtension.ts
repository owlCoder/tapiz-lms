import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

export interface FindMatch {
  from: number;
  to: number;
}

interface FindState {
  term: string;
  caseSensitive: boolean;
  matches: FindMatch[];
  /** Index into `matches`, or -1 when there are none. */
  active: number;
}

export const findReplacePluginKey = new PluginKey<FindState>("findReplace");

const EMPTY: FindState = { term: "", caseSensitive: false, matches: [], active: -1 };

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    findReplace: {
      /** Sets the search term and recomputes matches, keeping the active one if still valid. */
      setSearchTerm: (term: string, caseSensitive: boolean) => ReturnType;
      /** Moves the active match by `delta`, wrapping at both ends. */
      cycleMatch: (delta: number) => ReturnType;
      /** Replaces the active match and re-searches from the same position. */
      replaceActive: (replacement: string) => ReturnType;
      /** Replaces every match in one transaction, so it is a single undo step. */
      replaceAllMatches: (replacement: string) => ReturnType;
      clearSearch: () => ReturnType;
    };
  }
}

/**
 * Collects every occurrence of `term` in the document.
 *
 * Walks text nodes and concatenates them per text-block, because a single visual word can be split
 * across several ProseMirror text nodes when marks change mid-word (`sea<b>rch</b>`). Searching each
 * node in isolation would silently miss those, which reads as a broken search.
 */
function findMatches(doc: import("@tiptap/pm/model").Node, term: string, caseSensitive: boolean): FindMatch[] {
  if (!term) return [];
  const needle = caseSensitive ? term : term.toLowerCase();
  const matches: FindMatch[] = [];

  doc.descendants((node, pos) => {
    if (!node.isTextblock) return;

    // Offsets are relative to the block's content start, which is `pos + 1`.
    let text = "";
    node.forEach((child) => {
      text += child.isText ? (child.text ?? "") : " ".repeat(child.nodeSize);
    });
    const haystack = caseSensitive ? text : text.toLowerCase();

    let index = haystack.indexOf(needle);
    while (index !== -1) {
      const from = pos + 1 + index;
      matches.push({ from, to: from + term.length });
      // Non-overlapping, matching what every editor's find does.
      index = haystack.indexOf(needle, index + needle.length);
    }
    // Text blocks do not nest, so there is nothing below this one to search.
    return false;
  });

  return matches;
}

/**
 * Find & replace over the document, highlighting matches with decorations.
 *
 * Decorations rather than marks: a highlight here is a view concern, not content. Using marks would
 * dirty the document, enter the undo stack and get persisted, so simply opening the search panel
 * would mark the document unsaved.
 */
export const FindReplace = Extension.create({
  name: "findReplace",

  addProseMirrorPlugins() {
    return [
      new Plugin<FindState>({
        key: findReplacePluginKey,

        state: {
          init: () => EMPTY,
          apply(tr, value, _oldState, newState) {
            const meta = tr.getMeta(findReplacePluginKey) as Partial<FindState> | undefined;

            if (meta) {
              const term = meta.term ?? value.term;
              const caseSensitive = meta.caseSensitive ?? value.caseSensitive;
              const matches = findMatches(newState.doc, term, caseSensitive);
              const active = matches.length === 0
                ? -1
                : Math.min(Math.max(meta.active ?? value.active, 0), matches.length - 1);
              return { term, caseSensitive, matches, active };
            }

            // The document changed underneath an open search: recompute so highlights never point
            // at stale positions, and keep the active index in range as matches disappear.
            if (tr.docChanged && value.term) {
              const matches = findMatches(newState.doc, value.term, value.caseSensitive);
              const active = matches.length === 0 ? -1 : Math.min(value.active, matches.length - 1);
              return { ...value, matches, active };
            }

            return value;
          },
        },

        props: {
          decorations(state) {
            const search = findReplacePluginKey.getState(state);
            if (!search?.matches.length) return DecorationSet.empty;
            return DecorationSet.create(
              state.doc,
              search.matches.map((match, index) =>
                Decoration.inline(match.from, match.to, {
                  class: index === search.active
                    ? "tapiz-find-match is-active"
                    : "tapiz-find-match",
                })),
            );
          },
        },
      }),
    ];
  },

  addCommands() {
    return {
      setSearchTerm: (term, caseSensitive) => ({ tr, dispatch }) => {
        if (dispatch) dispatch(tr.setMeta(findReplacePluginKey, { term, caseSensitive, active: 0 }));
        return true;
      },

      cycleMatch: (delta) => ({ state, tr, dispatch }) => {
        const search = findReplacePluginKey.getState(state);
        if (!search?.matches.length) return false;
        const count = search.matches.length;
        // `+ count` keeps the modulo positive when stepping backwards off zero.
        const active = (search.active + delta + count) % count;
        if (dispatch) {
          const match = search.matches[active];
          dispatch(
            tr.setMeta(findReplacePluginKey, { ...search, active })
              .setSelection(TextSelection.create(tr.doc, match.from, match.to))
              .scrollIntoView(),
          );
        }
        return true;
      },

      replaceActive: (replacement) => ({ state, tr, dispatch }) => {
        const search = findReplacePluginKey.getState(state);
        if (!search?.matches.length || search.active < 0) return false;
        const match = search.matches[search.active];
        if (dispatch) {
          tr.insertText(replacement, match.from, match.to);
          // Re-search on the rewritten doc, holding the same index so "replace" repeatedly walks
          // forward through the document instead of sticking on one spot.
          dispatch(tr.setMeta(findReplacePluginKey, { ...search, active: search.active }));
        }
        return true;
      },

      replaceAllMatches: (replacement) => ({ state, tr, dispatch }) => {
        const search = findReplacePluginKey.getState(state);
        if (!search?.matches.length) return false;
        if (dispatch) {
          // Applied back-to-front so each replacement cannot shift the positions of the ones
          // still pending, which it would whenever the replacement differs in length.
          for (let i = search.matches.length - 1; i >= 0; i--) {
            const match = search.matches[i];
            tr.insertText(replacement, match.from, match.to);
          }
          dispatch(tr.setMeta(findReplacePluginKey, { ...search, active: 0 }));
        }
        return true;
      },

      clearSearch: () => ({ tr, dispatch }) => {
        if (dispatch) dispatch(tr.setMeta(findReplacePluginKey, { ...EMPTY }));
        return true;
      },
    };
  },
});
