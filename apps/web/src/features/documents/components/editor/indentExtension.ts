import { Extension } from "@tiptap/core";

const MAX_INDENT = 8;
const INDENT_TYPES = ["paragraph", "heading"];

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    indent: {
      /** Increase the indent level of the selected block(s) by one. */
      indent: () => ReturnType;
      /** Decrease the indent level of the selected block(s) by one. */
      outdent: () => ReturnType;
    };
  }
}

/**
 * Adds an `indent` attribute (0..MAX_INDENT) to paragraph/heading nodes. Rendered as a left margin
 * on screen and mapped to a per-level mm offset in the PDF generator. Kept deliberately small so the
 * PDF mapping stays predictable.
 */
export const Indent = Extension.create({
  name: "indent",

  addGlobalAttributes() {
    return [
      {
        types: INDENT_TYPES,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => {
              const value = parseInt(element.style.marginLeft || "0", 10);
              return Number.isFinite(value) && value > 0 ? Math.round(value / 24) : 0;
            },
            renderHTML: (attributes) => {
              const level = Number(attributes.indent) || 0;
              return level > 0 ? { style: `margin-left: ${level * 24}px` } : {};
            },
          },
        },
      },
    ];
  },

  addCommands() {
    const setIndent = (delta: number) => () => ({ state, dispatch }: { state: import("@tiptap/pm/state").EditorState; dispatch?: (tr: import("@tiptap/pm/state").Transaction) => void }) => {
      const { selection, tr } = state;
      let changed = false;
      state.doc.nodesBetween(selection.from, selection.to, (node, pos) => {
        if (!INDENT_TYPES.includes(node.type.name)) return;
        const current = Number(node.attrs.indent) || 0;
        const next = Math.min(MAX_INDENT, Math.max(0, current + delta));
        if (next !== current) {
          tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
          changed = true;
        }
      });
      if (changed && dispatch) dispatch(tr);
      return changed;
    };

    return {
      indent: setIndent(1),
      outdent: setIndent(-1),
    };
  },
});
