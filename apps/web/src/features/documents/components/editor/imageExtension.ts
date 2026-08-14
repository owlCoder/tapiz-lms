import { Node, mergeAttributes, type Editor } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    storageImage: {
      /** Inserts an image that lives in the storage service, addressed by its file id. */
      setStorageImage: (attrs: { fileId: string; width?: number; alt?: string }) => ReturnType;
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
    return [
      "img",
      mergeAttributes(HTMLAttributes, {
        src: url ?? "",
        alt: (node.attrs.alt as string | null) ?? "",
        "data-file-id": fileId ?? "",
        class: "tapiz-doc-image",
        ...(width ? { style: `width: ${width}%` } : {}),
      }),
    ];
  },

  parseHTML() {
    // Only re-adopts our own serialization; a pasted <img src="..."> carries no file id and is
    // dropped, which keeps external/base64 images out by construction.
    return [{
      tag: "img[data-file-id]",
      getAttrs: (element) => {
        const fileId = (element as HTMLElement).getAttribute("data-file-id");
        return fileId ? { fileId } : false;
      },
    }];
  },

  addCommands() {
    return {
      setStorageImage: (attrs) => ({ commands }) =>
        commands.insertContent({ type: this.name, attrs }),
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
