import { Node, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    pageBreak: {
      /** Inserts a hard page break, forcing the following content onto a new PDF page. */
      setPageBreak: () => ReturnType;
    };
  }
}

/**
 * A hard page break.
 *
 * Distinct from `horizontalRule`, which the Layout ribbon used to insert in its place: a rule is a
 * visible divider that changes nothing about pagination, so "page break" previously drew a line and
 * left the export exactly as it was. This node carries no visual weight of its own in the PDF -
 * `blockRenderers` turns it into `addPage()` - and renders on screen as a labelled dashed divider
 * so the author can see where the page will actually end.
 */
export const PageBreak = Node.create({
  name: "pageBreak",
  group: "block",
  // No content and no selectable interior: it behaves as a single indivisible block.
  atom: true,
  selectable: true,

  parseHTML() {
    return [{ tag: "div[data-page-break]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-page-break": "" })];
  },

  addCommands() {
    return {
      setPageBreak: () => ({ chain }) =>
        chain()
          .insertContent({ type: this.name })
          // Without a trailing paragraph a break inserted at the end of the document leaves the
          // caret with nowhere to go, and the author cannot type after their own page break.
          .command(({ tr, dispatch, editor }) => {
            const { doc } = tr;
            const isLast = doc.lastChild?.type.name === this.name;
            if (isLast && dispatch) {
              tr.insert(doc.content.size, editor.schema.nodes.paragraph.create());
            }
            return true;
          })
          .run(),
    };
  },
});
