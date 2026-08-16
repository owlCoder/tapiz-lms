import { Node, mergeAttributes, type Editor } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    storageImage: {
      /** Inserts an image that lives in the storage service, addressed by its file id. */
      setStorageImage: (attrs: { fileId: string; width?: number; alt?: string }) => ReturnType;
      /**
       * Toggles an existing image node (targeted by its document position) between inline flow and
       * floating. `flowY`/`x` are required going floating (the caller computes them from the node's
       * current DOM position — see `DocumentContextMenu`'s detach action) and ignored going back to
       * inline, since an inline image has no free position of its own.
       */
      setImageFloating: (pos: number, attrs: { floating: boolean; flowY?: number; x?: number }) => ReturnType;
    };
  }
}

/** Resolves a storage file id to a renderable URL. Signed URLs expire, hence the indirection. */
export type ImageUrlResolver = (fileId: string) => string | undefined;

export interface StorageImageOptions {
  /** Unused placeholder kept so `configure()` stays available for future options. */
  unused?: never;
}

export interface StorageImageStorage {
  /**
   * Current URL resolver, swapped in from React via an effect (see `setImageUrlResolver`).
   *
   * Lives in extension storage rather than in `options` because `useEditor` snapshots extension
   * config at create time: passing the resolver as an option would permanently bake in the first
   * (empty) one, and re-creating the editor to refresh it would throw away undo history and the
   * cursor every time an image finished loading.
   */
  resolveUrl: ImageUrlResolver | undefined;
}

/**
 * Inline image node addressed by STORAGE FILE ID, not by URL.
 *
 * Written by hand instead of using `@tiptap/extension-image` because that extension is built
 * around a `src` attribute: it would happily round-trip a `data:` URL into the document JSON, which
 * is exactly what the server sanitizer rejects and what would bloat `documents.content`. Here the
 * persisted attribute is a `fileId`, and the URL is resolved at render time and never serialized.
 *
 * `width` is a percentage of the text column (not pixels) so a document reflows sensibly across
 * screen widths and maps predictably onto the PDF page.
 */
export const StorageImage = Node.create<StorageImageOptions, StorageImageStorage>({
  name: "image",
  group: "block",
  atom: true,
  draggable: true,

  addStorage() {
    return { resolveUrl: undefined };
  },

  addAttributes() {
    return {
      fileId: { default: null },
      width: { default: null },
      alt: { default: null },
      /*
       * Floating position, v1 scope: always renders above text (no z-index attr — a deliberate
       * simplification, not an oversight; true text-wrap/behind-text layering is out of scope).
       * `flowY` is an absolute pixel offset from the top of `.tapiz-doc-flow`, in the same
       * coordinate space `applyPageBreaks` already measures via `offsetTop` — NOT a page index.
       * Storing a page index would go stale the moment earlier content reflows (pages are
       * simulated, not real DOM containers); storing a flow-relative offset instead lets the
       * overlay in `DocumentEditorTiptap.tsx` derive "which page it's currently on" live against
       * `pageGuideTops`, self-correcting the same way hard page breaks already do.
       */
      floating: { default: false },
      flowY: { default: null },
      x: { default: null },
    };
  },

  /*
   * `src` is resolved for display only. It is deliberately absent from `addAttributes`, so it never
   * enters `getJSON()` and therefore never reaches the server or the database.
   */
  renderHTML({ HTMLAttributes, node }) {
    const fileId = node.attrs.fileId as string | null;
    const url = fileId ? this.storage.resolveUrl?.(fileId) : undefined;
    const width = Number(node.attrs.width) || null;
    const floating = !!node.attrs.floating;
    const flowY = Number(node.attrs.flowY);
    const x = Number(node.attrs.x);

    if (floating) {
      // The React overlay (`.tapiz-doc-floating-images-layer`) is the sole visible renderer for a
      // floating image — it needs live `pageGuideTops` from component state, which this static
      // `renderHTML` cannot access. This node still occupies its ProseMirror document position (so
      // selection/undo/copy-paste keep working), but must render invisibly here or the same image
      // paints twice: once inline via this node, once in the overlay. `display: none` (not just
      // `position: absolute`) is what actually removes it from paint, not just from layout flow.
      return [
        "img",
        mergeAttributes(HTMLAttributes, {
          src: url ?? "",
          alt: (node.attrs.alt as string | null) ?? "",
          "data-file-id": fileId ?? "",
          class: "tapiz-doc-image tapiz-doc-floating-image-source",
          "data-floating": "",
          "data-flow-y": Number.isFinite(flowY) ? String(flowY) : "",
          style: `display: none;${Number.isFinite(x) ? ` left: ${x}px;` : ""}`,
        }),
      ];
    }

    const styleParts: string[] = [];
    if (width) styleParts.push(`width: ${width}%`);
    return [
      "img",
      mergeAttributes(HTMLAttributes, {
        src: url ?? "",
        alt: (node.attrs.alt as string | null) ?? "",
        "data-file-id": fileId ?? "",
        class: "tapiz-doc-image",
        ...(styleParts.length ? { style: styleParts.join("; ") } : {}),
      }),
    ];
  },

  parseHTML() {
    // Only re-adopts our own serialization; a pasted <img src="..."> carries no file id and is
    // dropped, which keeps external/base64 images out by construction.
    return [{
      tag: "img[data-file-id]",
      getAttrs: (element) => {
        const el = element as HTMLElement;
        const fileId = el.getAttribute("data-file-id");
        if (!fileId) return false;
        const floating = el.hasAttribute("data-floating");
        if (!floating) return { fileId };
        const flowY = Number(el.getAttribute("data-flow-y"));
        const left = Number.parseFloat(el.style.left || "");
        return {
          fileId,
          floating: true,
          flowY: Number.isFinite(flowY) ? flowY : null,
          x: Number.isFinite(left) ? left : null,
        };
      },
    }];
  },

  addCommands() {
    return {
      setStorageImage: (attrs) => ({ commands }) =>
        commands.insertContent({ type: this.name, attrs }),
      setImageFloating: (pos, attrs) => ({ tr, dispatch }) => {
        const node = tr.doc.nodeAt(pos);
        if (!node || node.type.name !== "image") return false;
        if (dispatch) {
          const nextAttrs = attrs.floating
            ? { ...node.attrs, floating: true, flowY: attrs.flowY ?? 0, x: attrs.x ?? 0 }
            : { ...node.attrs, floating: false, flowY: null, x: null };
          tr.setNodeMarkup(pos, undefined, nextAttrs);
        }
        return true;
      },
    };
  },
});

/**
 * Swaps in the current URL resolver on a live editor. Called from an effect, so the resolver can
 * change (as ids resolve) without re-creating the editor.
 */
export function setImageUrlResolver(editor: Editor, resolveUrl: ImageUrlResolver | undefined): void {
  // `editor.storage` is typed as a fixed record of the built-in extensions, so a custom
  // extension's slot needs the cast to be reachable by name.
  const storage = (editor.storage as unknown as Record<string, StorageImageStorage | undefined>)[
    StorageImage.name
  ];
  if (!storage) return;

  storage.resolveUrl = resolveUrl;

  /*
   * Tiptap does not re-run a node's `renderHTML` when only extension storage changes. An empty
   * transaction is still useful for editor consumers, but it cannot update an already-mounted
   * `<img>` node whose persisted attributes stayed the same. Update the mounted image elements
   * explicitly after a signed URL resolves; the URL remains presentation-only and the document
   * JSON is untouched.
   */
  editor.view.dom
    .querySelectorAll<HTMLImageElement>("img.tapiz-doc-image[data-file-id]")
    .forEach((image) => {
      const fileId = image.dataset.fileId;
      if (!fileId) return;
      image.src = resolveUrl?.(fileId) ?? "";
    });
}
